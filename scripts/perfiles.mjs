// Perfiles de marca para redes — avatar, portadas Facebook/LinkedIn e
// historias destacadas de Instagram (portada + slide 1080×1920).
// Uso: node perfiles.mjs [--solo avatar|portadas|historias|<nombre>]
// No requiere las apps dev — todo es HTML de marca puro (tema claro único).
// Salida: brand/perfil/
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import { iniciarMedia, paso, MARCA, TEMA, flyerHTML } from './lib-social.mjs';

const OUT = './brand/perfil';
mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;

// ---------- insumos de marca ----------
const marcaSvg = readFileSync('./brand/marca-a.svg', 'utf8');
const marca = (color) => marcaSvg.replaceAll('#0C1F18', color);

// wordmark oficial para fondos claros («a» + «leru» en una sola pieza)
const wordmarkSvg = readFileSync('./brand/logo-wordmark.svg', 'utf8');

// iconos Lucide auténticos — extrae el iconNode del paquete instalado
const ICONS_DIR = '../aleru/frontend/node_modules/lucide-svelte/dist/icons';
function icono(nombre, size, color, stroke = 1.7) {
	const src = readFileSync(`${ICONS_DIR}/${nombre}.svelte`, 'utf8');
	const node = JSON.parse(src.match(/const iconNode = (\[\[.*?\]\]);/s)[1]);
	const hijos = node
		.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`)
		.join('');
	return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${hijos}</svg>`;
}

const baseCss = `
	* { margin:0; padding:0; box-sizing:border-box }
	@font-face { font-family:'Outfit'; src:url('/media/scripts/fixtures/Outfit-Bold.ttf'); font-weight:700 }
	body { overflow:hidden; font-family:'Outfit',sans-serif }
	.marca svg, .word svg { width:100%; height:100%; display:block }`;

const doc = (w, h, bg, cuerpo, extra = '') => `<!doctype html><html><head><meta charset="utf-8"></head><body style="width:${w}px;height:${h}px;background:${bg}">${cuerpo}<style>${baseCss}${extra}</style></body></html>`;

// ---------- avatar ----------
// 1080×1080 — IG/FB/LinkedIn/TikTok recortan a círculo: la «a» va dentro
// de la zona segura central. Esmeralda con gradiente + luz suave arriba:
// sigue siendo solo la «a» pero deja de verse plano junto a las escenas
const htmlAvatar = () => doc(1080, 1080, MARCA.esmeralda, `
	<div style="position:absolute;inset:0;background:linear-gradient(140deg,#14BD85 0%,#0E9F6E 46%,#096E4C 100%)"></div>
	<div style="position:absolute;inset:0;background:radial-gradient(circle at 32% 20%,rgba(255,255,255,.30),transparent 48%)"></div>
	<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 118%,rgba(4,20,14,.38),transparent 60%)"></div>
	<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative">
		<div class="marca" style="position:relative;width:560px;height:560px;filter:drop-shadow(0 14px 34px rgba(4,20,14,.35))">${marca('#FFFDF8')}</div>
	</div>`);

// ---------- portadas ----------
const TAGLINE = 'Punto de venta, inventario y facturación fiscal — para negocios en Venezuela';
const ESCENA_PORTADA = 'social/escenas/perfil-portada.jpg';
const ESCENA_PERFIL = (n) => `social/escenas/perfil-${n}.jpg`;

// fondo fotográfico compartido: escena + scrim para legibilidad del bloque
const fondoDiv = (escena, scrim = 'rgba(6,18,13,.55)') =>
	`<div style="position:absolute;inset:0;background:url('/media/${escena}') center/cover no-repeat"></div>
	<div style="position:absolute;inset:0;background:${scrim}"></div>`;

const cssFondo = `
	.confondo .word svg { filter:brightness(0) invert(1) }
	.confondo { position:relative; z-index:1 }`;

const htmlPortada = ({ w, h, fila }) => {
	const t = TEMA;
	const wh = fila ? Math.round(h * 0.42) : Math.round(h * 0.13);
	const word = `<div class="word" style="width:${Math.round(wh * 340 / 96)}px;height:${wh}px">${wordmarkSvg}</div>`;
	const tag = `<div style="font-size:${Math.round(h * (fila ? 0.13 : 0.045))}px;color:rgba(255,255,255,.92);line-height:1.35;text-shadow:0 2px 14px rgba(0,0,0,.5)">${TAGLINE}</div>`;
	const url = `<div style="margin-top:${Math.round(h * (fila ? 0.08 : 0.02))}px;font-size:${Math.round(h * (fila ? 0.095 : 0.032))}px;font-weight:700;letter-spacing:2.5px;color:#7BE0B6;text-transform:uppercase;text-shadow:0 2px 10px rgba(0,0,0,.5)">aleruapp.com</div>`;
	const cuerpo = `${fondoDiv(ESCENA_PORTADA, fila ? 'linear-gradient(90deg,rgba(6,18,13,.72) 0%,rgba(6,18,13,.38) 60%,rgba(6,18,13,.20) 100%)' : 'rgba(6,18,13,.55)')}<div class="confondo" style="width:100%;height:100%">` + (fila
		? `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:space-between;padding:0 ${Math.round(h * 0.32)}px">
			${word}
			<div style="text-align:right;max-width:52%">${tag}${url}</div>
		</div>`
		: `<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${Math.round(h * 0.05)}px;text-align:center">
			${word}<div style="max-width:78%">${tag}</div>${url}
		</div>`) + `</div>`;
	return doc(w, h, MARCA.ink, cuerpo, cssFondo);
};

// ---------- portada Facebook ----------
// FB recorta la portada según superficie: en desktop muestra una franja
// ~2.63:1 (recorta ~16% arriba y ~16% abajo de una imagen 16:9) y en
// móvil casi completa. Todo lo importante va dentro de la banda central
// (18%..82% del alto) — el bloque queda visible en todas las vistas.
const htmlPortadaFB = ({ w, h, shot }) => {
	const t = TEMA;
	const word = `<div class="word" style="width:300px;height:85px">${wordmarkSvg}</div>`;
	const tag = `<div style="font-size:30px;color:rgba(255,255,255,.92);line-height:1.35;max-width:560px;text-shadow:0 2px 14px rgba(0,0,0,.5)">${TAGLINE}</div>`;
	const url = `<div style="margin-top:22px;display:inline-block;font-size:20px;font-weight:700;letter-spacing:2px;color:#fff;background:${MARCA.esmeralda};padding:10px 22px;border-radius:999px;box-shadow:0 8px 22px rgba(14,159,110,.45)">aleruapp.com</div>`;
	const chip = (txt) => `<div style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.14);backdrop-filter:blur(14px);border:1.5px solid rgba(255,255,255,.35);border-radius:14px;padding:10px 16px;font-size:19px;font-weight:700;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.30)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#8BE3BF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>${txt}</div>`;
	const mockup = shot ? `
		<div style="display:flex;flex-direction:column;align-items:center;gap:26px">
			<div style="width:640px;transform:rotate(-3deg)">
				<div style="border-radius:14px;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.45);background:#fff;border:1px solid #E0E9E3">
					<div style="display:flex;align-items:center;gap:6px;padding:10px 14px;background:#F4F7F5;border-bottom:1px solid #E0E9E3">
						<i style="width:9px;height:9px;border-radius:50%;background:#D3DDD6"></i><i style="width:9px;height:9px;border-radius:50%;background:#D3DDD6"></i><i style="width:9px;height:9px;border-radius:50%;background:#D3DDD6"></i>
						<div class="marca" style="width:15px;height:15px;margin-left:8px">${marca(MARCA.esmeralda)}</div>
						<span style="font-size:14px;color:${t.sub};margin-left:4px">demo.aleruapp.com</span>
					</div>
					<img src="/media/${shot}" style="display:block;width:100%" alt="">
				</div>
			</div>
			<div style="display:flex;gap:14px">${chip('Cobra en Bs y $')}${chip('Sin internet también')}</div>
		</div>` : '';
	const cuerpo = `${fondoDiv(ESCENA_PORTADA, 'linear-gradient(90deg,rgba(6,18,13,.78) 0%,rgba(6,18,13,.42) 62%,rgba(6,18,13,.22) 100%)')}
		<div class="confondo" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:${shot ? 90 : 0}px;padding:0 90px">
			<div style="display:flex;flex-direction:column;align-items:${shot ? 'flex-start' : 'center'};text-align:${shot ? 'left' : 'center'}">
				${word}${tag}${url}
			</div>
			${mockup}
		</div>`;
	return doc(w, h, MARCA.ink, cuerpo, cssFondo);
};

// ---------- historias destacadas ----------
// secciones de conversión (no features sueltos): cada una tiene portada
// (icono, círculo IG) + slide 1080×1920 con el contenido de la sección
const DESTACADAS = [
	{
		nombre: 'producto', icon: 'monitor-smartphone',
		story: {
			badge: 'Producto', titulo: 'Todo tu negocio en un solo lugar', acento: 'un solo lugar',
			items: [
				'Punto de venta (TPV)|Cobra en $, Bs y € — también sin internet',
				'Inventario real|Stock, compras y lotes que descuentan solos',
				'Comandas digitales|Del pedido a la cocina sin papel',
				'Finanzas y cuadres|Cada bolívar y dólar cuadrado al cierre',
				'Facturación fiscal|Documentos SENIAT emitidos al vender'
			],
			sub: 'Una suite, todas las piezas hablando entre sí.',
			cta: 'aleruapp.com/producto'
		}
	},
	{
		nombre: 'precios', icon: 'tag',
		story: {
			badge: 'Precios', titulo: 'Planes para cada etapa de tu negocio', acento: 'cada etapa',
			items: [
				'Básico — $29/mes|1 caja · 1 estación · 3 usuarios · 300 productos',
				'Comercio — $55/mes|2 cajas · 3 estaciones · 6 usuarios · ilimitado + fiscal',
				'Negocio — $95/mes|3 cajas · 6 estaciones · 15 usuarios · todo incluido',
				'Pago anual|2 meses de regalo en cualquier plan'
			],
			sub: 'Precios sujetos a cambios — los vigentes siempre en aleruapp.com/planes',
			cta: 'aleruapp.com/planes'
		}
	},
	{
		nombre: 'fiscal', icon: 'receipt',
		story: {
			badge: 'Fiscal', titulo: 'Facturación fiscal lista para el SENIAT', acento: 'SENIAT',
			items: [
				'Documento fiscal al cobrar|Número de control y formato de providencia',
				'Imprentas digitales|TFHKA, CG Imprenta Digital y Unidigital',
				'IGTF automático|El 3% a divisas calculado solo',
				'Libros de ventas|Listos para la declaración de IVA',
				'Retenciones de IVA|Comprobantes y seguimiento incluidos'
			],
			sub: 'Prepárate antes de que la providencia te agarre vendiendo a mano.',
			cta: 'aleruapp.com/facturacion-fiscal'
		}
	},
	{
		nombre: 'portal', icon: 'user-round-cog',
		story: {
			badge: 'Autogestión', titulo: 'Tu cuenta, bajo tu control', acento: 'tu control',
			items: [
				'Suscripción y pagos|Facturas y link de pago siempre a la mano',
				'Cambio de plan|Upgrade inmediato, downgrade al corte',
				'Tu negocio y tu marca|Datos, colores y logo de tu instalación',
				'Soporte directo|Tickets con seguimiento desde el portal',
				'Seguridad|Sesiones, PIN del admin y correos de aviso'
			],
			sub: 'Todo lo administras tú — sin llamadas ni esperas.',
			cta: 'autogestion.aleruapp.com'
		}
	},
	{
		nombre: 'atencion', icon: 'headset',
		story: {
			badge: 'Atención', titulo: 'Soporte real, de gente real', acento: 'gente real',
			items: [
				'Tickets desde tu portal|Abre, sigue y responde en un solo lugar',
				'Respuesta con contexto|Vemos tu instalación, no adivinamos',
				'Documentación clara|Guías y FAQ siempre disponibles',
				'Estado de tu instalación|Programaciones y avisos por adelantado'
			],
			sub: 'Cuando tu negocio no puede parar, nosotros tampoco.',
			cta: 'aleruapp.com/docs/faq'
		}
	}
];

// portada de destacada: escena propia + scrim + chip de vidrio con el glifo —
// IG recorta a círculo así que icono y chip van en la zona segura central
const htmlPortadaHistoria = (d) => doc(1080, 1080, MARCA.ink, `
	${fondoDiv(ESCENA_PERFIL(d.nombre), 'rgba(6,18,13,.50)')}
	<div style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center">
		<div style="display:flex;align-items:center;justify-content:center;width:520px;height:520px;border-radius:120px;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.30);backdrop-filter:blur(18px);box-shadow:0 30px 80px rgba(0,0,0,.35)">
			${icono(d.icon, 250, '#fff')}
		</div>
		<div class="word" style="position:absolute;bottom:60px;left:50%;transform:translateX(-50%);width:190px;height:54px;filter:brightness(0) invert(1)">${wordmarkSvg}</div>
	</div>`);

// ---------- producción ----------
const PIEZAS = [
	{ grupo: 'avatar', nombre: 'avatar', w: 1080, h: 1080, html: htmlAvatar() },
	{ grupo: 'portadas', nombre: 'portada-facebook', w: 1640, h: 924, html: htmlPortadaFB({ w: 1640, h: 924 }) },
	{ grupo: 'portadas', nombre: 'portada-facebook-mockup', w: 1640, h: 924, html: htmlPortadaFB({ w: 1640, h: 924, shot: 'web/tpv-venta.png' }) },
	{ grupo: 'portadas', nombre: 'portada-facebook-mockup-dashboard', w: 1640, h: 924, html: htmlPortadaFB({ w: 1640, h: 924, shot: 'web/suite-dashboard.png' }) },
	{ grupo: 'portadas', nombre: 'portada-linkedin', w: 1128, h: 191, html: htmlPortada({ w: 1128, h: 191, fila: true }) },
	...DESTACADAS.flatMap((d) => [
		{ grupo: 'historias', nombre: `historia-${d.nombre}`, w: 1080, h: 1080, html: htmlPortadaHistoria(d) },
		{ grupo: 'historias', nombre: `historia-${d.nombre}-story`, w: 1080, h: 1920, html: flyerHTML({ ...d.story, estilo: 'lista', fondo: ESCENA_PERFIL(d.nombre), w: 1080, h: 1920 }) }
	])
];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const docs = new Map(PIEZAS.map((p) => [`/p/${p.nombre}`, p.html]));
const { srv, url: baseUrl } = await iniciarMedia(docs);

for (const pieza of PIEZAS) {
	if (solo && pieza.grupo !== solo && pieza.nombre !== solo) continue;
	process.stdout.write(`${pieza.nombre} … `);
	try {
		const ctx = await browser.newContext({ viewport: { width: pieza.w, height: pieza.h } });
		const p = await ctx.newPage();
		await p.goto(`${baseUrl}/p/${pieza.nombre}`, { waitUntil: 'networkidle' });
		await p.evaluate(() => document.fonts.ready);
		await paso(p, 250);
		await p.screenshot({ path: `${OUT}/${pieza.nombre}.png` });
		await ctx.close();
		console.log('ok');
	} catch (e) {
		console.log(`ERROR: ${e.message.split('\n').slice(0, 4).join(' | ')}`);
	}
}

await browser.close();
srv.close();
console.log('listo → brand/perfil/');
