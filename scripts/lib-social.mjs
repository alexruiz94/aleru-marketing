// Helpers compartidos — capturas sociales (flyers + reels)
import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FIXTURES } from './fixtures.mjs';

export const APPS = {
	SUITE: 'http://localhost:38410',
	TPV: 'http://localhost:38411',
	HUB: 'http://localhost:38413',
	ESTACIONES: 'http://localhost:38414',
	WEB: 'https://aleruapp.com'
};

export const MARCA = { esmeralda: '#0E9F6E', esmeraldaDark: '#0B7A55', ink: '#0C1F18', moss: '#123526', bone: '#F4F1EA', grayAl: '#8FA89B' };

// marca oficial inline — el wordmark con la «a» recoloreada a esmeralda
// (primer fill = la «a», el resto «leru» queda en ink) y la «a» sola
export const WORDMARK = readFileSync('./brand/logo-wordmark.svg', 'utf8').replace('#0C1F18', MARCA.esmeralda);
const MARCA_A = readFileSync('./brand/marca-a.svg', 'utf8').replaceAll('#0C1F18', MARCA.esmeralda);

export function ffmpegPath() {
	if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
	if (existsSync('./scripts/tools/ffmpeg/bin/ffmpeg.exe')) return './scripts/tools/ffmpeg/bin/ffmpeg.exe';
	return 'ffmpeg';
}
export const FFMPEG = ffmpegPath();

export function duracion(path) {
	try { execFileSync(FFMPEG, ['-i', path], { encoding: 'utf8', stdio: 'pipe' }); }
	catch (e) {
		const m = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(String(e.stderr ?? ''));
		if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3];
	}
	return 0;
}

export const authInit = (usuario, extra = '') => `
	localStorage.setItem('aleru_token', 'capturas');
	localStorage.setItem('aleru_usuario', ${JSON.stringify(JSON.stringify(usuario))});
	sessionStorage.setItem('aleru_bienvenida', '1');
	${extra}
`;

const API_HOST = 'localhost:38400';
export async function interceptar(context) {
	await context.route((url) => url.host === API_HOST, async (route) => {
		const req = route.request();
		const url = new URL(req.url());
		const path = url.pathname;
		if (path.includes('/hub') || path.includes('negotiate')) return route.abort();
		const hit = FIXTURES[path];
		let body;
		if (typeof hit === 'function') body = hit(url, req.method(), req);
		else if (hit !== undefined) body = hit;
		else { console.log(`  [sin fixture] ${req.method()} ${path}${url.search}`); body = req.method() === 'GET' ? [] : {}; }
		return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
	});
}

export const paso = (p, ms = 700) => p.waitForTimeout(ms);

// mini servidor local — sirve fuentes, logo, shots y clips al navegador
// (las páginas generadas referencian /media/<ruta-relativa-a-capturas>)
export function iniciarMedia(docs = new Map()) {
	const srv = createServer((req, res) => {
		const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
		const doc = docs.get(path);
		if (doc !== undefined) {
			res.setHeader('content-type', path.endsWith('.css') ? 'text/css' : 'text/html');
			return res.end(doc);
		}
		const rel = path.startsWith('/media/') ? path.slice(7) : null;
		const file = rel && !rel.includes('..') ? `./${rel}` : null;
		if (file && existsSync(file)) {
			const ext = file.split('.').pop();
			const tipos = { png: 'image/png', webp: 'image/webp', ttf: 'font/ttf', webm: 'video/webm', mp4: 'video/mp4', mp3: 'audio/mpeg' };
			res.setHeader('content-type', tipos[ext] ?? 'application/octet-stream');
			return res.end(readFileSync(file));
		}
		res.statusCode = 404;
		res.end();
	});
	return new Promise((resolve) => {
		srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}` }));
	});
}

const CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;
const ARROW = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`;

// ---------- plantilla de marca ----------
// UN SOLO TEMA — claro, igual que la interfaz del producto, la web y
// los portales: blanco → verde muy sutil, tinta esmeralda.
export const TEMA = {
	bg: `radial-gradient(52% 36% at 90% -8%, rgba(14,159,110,.15), transparent 60%), radial-gradient(44% 30% at -8% 108%, rgba(14,159,110,.10), transparent 56%), linear-gradient(166deg, #FFFFFF 0%, #EDF3EF 100%)`,
	texto: MARCA.ink, acento: MARCA.esmeraldaDark, sub: '#55675C',
	badge: `border:none; color:#fff; background:${MARCA.esmeralda}`,
	chip: `background:#fff; border:1.5px solid #E0E9E3; color:${MARCA.ink}; box-shadow:0 10px 26px rgba(12,31,24,.08)`,
	word: MARCA.ink, punto: MARCA.esmeralda,
	cta: `background:${MARCA.esmeralda}; color:#fff`,
	brillo: 'rgba(14,159,110,.20)'
};

// flyer diseñado — badge + titular + contenido + bullets + CTA.
// estilo: 'mockup' | 'lista' | 'dato'
//   mockup → shot + shotTipo ('phone'|'browser') · video: <video> en vez de <img>
//            los bullets flotan como tarjetas sobre el mockup
//   lista  → items: ['título|detalle', ...] tarjetas numeradas (sin captura)
//   dato   → stat + statPie — el número es el protagonista
// fondo: ruta /media de una foto (escenas.mjs) — va detrás con velo claro
// anim: animaciones de entrada CSS (para escenas grabadas) · dur: seg. de escena (outro)
export function flyerHTML({ badge, titulo, acento, sub, bullets = [], shot = null, shotTipo = 'phone', video = false, cta = 'aleruapp.com', estilo = 'mockup', items = [], stat = '', statPie = '', w = 1080, h = 1350, anim = false, dur = 0, navidad = false, anioNuevo = false, opciones = [], hint = '', placeholder = 'Tu respuesta…', fondo = null }) {
	const t = TEMA;
	const cuadrado = w / h > 0.85 && w / h < 1.35; // 1080×1080
	const esc = h / 1350;                        // escala tipográfica base
	const padX = Math.round(w * 0.066), padY = Math.round(h * 0.048);
	const tituloHtml = acento ? titulo.replace(acento, `<em>${acento}</em>`) : titulo;
	const statHtml = acento ? stat.replace(acento, `<em>${acento}</em>`) : stat;

	// ----- contenido central por estilo -----
	const media = shot
		? (video
			? `<video src="/media/${shot}" autoplay muted loop playsinline></video>`
			: `<img src="/media/${shot}" alt="">`)
		: '';
	// el mockup se dimensiona por el ALTO que le queda — nunca toca texto ni footer.
	// aspectos: browser 1200×900 (4:3 + barra) · phone 9:16 (+ borde)
	const zonaH = Math.round(h * (cuadrado ? 0.40 : 0.46));
	const zonaW = Math.round(w * 0.80);
	const browserW = Math.round(Math.min(zonaW, (zonaH - 34) * (4 / 3)));
	const phoneW = Math.round(Math.min(w * 0.36, (zonaH - 24) * 0.5625));
	// bullets → tarjetas flotantes que montan los bordes del mockup
	const floatCard = (txt, clase) => `<div class="float ${clase}"><span class="ck">${CHECK}</span><span>${txt}</span></div>`;
	const flotantes = shot && bullets.length ? `
		${bullets[0] ? floatCard(bullets[0], 'f1') : ''}
		${bullets[1] ? floatCard(bullets[1], 'f2') : ''}
		${bullets[2] ? floatCard(bullets[2], 'f3') : ''}` : '';
	const mockup = shot ? `
		<div class="mockup">${flotantes}${shotTipo === 'phone'
			? `<div class="phone" style="width:${phoneW}px"><div class="notch"></div>${media}</div>`
			: `<div class="browser" style="width:${browserW}px"><div class="bar"><i></i><i></i><i></i><span class="bm">${MARCA_A}</span><span>demo.aleruapp.com</span></div>${media}</div>`}
		</div>` : '';
	const listaHtml = `<div class="items">${items.map((it, i) => {
		const [tt, dd] = it.split('|');
		return `<div class="item"><span class="num">${String(i + 1).padStart(2, '0')}</span><div><b>${tt}</b>${dd ? `<p>${dd}</p>` : ''}</div></div>`;
	}).join('')}</div>`;
	const datoHtml = `<div class="dato">${fondo ? '<div class="datocard">' : ''}<div class="stat">${statHtml}</div><div class="statbar"></div>${statPie ? `<div class="statpie">${statPie}</div>` : ''}${fondo ? '</div>' : ''}</div>`;
	// encuesta → opciones como tarjetas (el sticker nativo de IG va encima);
	// pregunta → caja de respuesta simulada (el sticker de pregunta la cubre)
	const encuestaHtml = `<div class="enc">${opciones.map((op, ix) => `<div class="opc ${ix === 0 ? 'a' : 'b'}"><span class="letra">${'AB'[ix]}</span><span>${op}</span></div>`).join('')}<div class="hint">${hint || 'Respóndenos: ¿A o B?'}</div></div>`;
	const preguntaHtml = `<div class="enc"><div class="cajar"><span>${placeholder}</span><span class="env">${ARROW}</span></div><div class="hint">${hint || 'Escríbenos tu respuesta'}</div></div>`;
	// sin mockup los bullets caen a chips en fila (piezas lista/dato)
	const bulletsHtml = !shot && bullets.length ? `<ul class="bullets">${bullets.map((b) => `<li>${CHECK}<span>${b}</span></li>`).join('')}</ul>` : '';

	const cuerpo = estilo === 'lista' ? listaHtml
		: estilo === 'dato' ? datoHtml
		: estilo === 'encuesta' ? encuestaHtml
		: estilo === 'pregunta' ? preguntaHtml
		: `<div class="cuerpo">${mockup}</div>`;

	// navidad — esferas colgantes del borde superior + copos de nieve.
	// Se pintan primero dentro de .stage → quedan sobre el fondo y debajo
	// del texto/tarjetas (zonas libres, opacidad baja en los copos).
	const esfera = (color) => `<svg viewBox="0 0 44 78" fill="none"><line x1="22" y1="0" x2="22" y2="15" stroke="${MARCA.grayAl}" stroke-width="1.5"/><rect x="15" y="14" width="14" height="7" rx="2.5" fill="#C9A44A"/><circle cx="22" cy="47" r="22" fill="${color}"/><ellipse cx="14" cy="39" rx="5.5" ry="4" fill="#fff" opacity=".4"/></svg>`;
	const copo = `<svg viewBox="-12 -12 24 24" fill="none" stroke="${t.texto}" stroke-width="1.4" stroke-linecap="round"><path d="M0 -11V11M-9.5 -5.5L9.5 5.5M9.5 -5.5L-9.5 5.5"/><path d="M0 -11L-2.6 -8M0 -11L2.6 -8M0 11L-2.6 8M0 11L2.6 8M-9.5 -5.5L-6.4 -6.2M-9.5 -5.5L-8.6 -8.7M9.5 5.5L6.4 6.2M9.5 5.5L8.6 8.7M9.5 -5.5L6.4 -6.2M9.5 -5.5L8.6 -8.7M-9.5 5.5L-6.4 6.2M-9.5 5.5L-8.6 8.7"/></svg>`;
	const navidadHtml = navidad ? `
		<div style="position:absolute;top:0;right:${Math.round(w * 0.045)}px;display:flex;align-items:flex-start;gap:${Math.round(w * 0.04)}px;pointer-events:none">
			<div style="width:${Math.round(56 * esc)}px">${esfera('#D64550')}</div>
			<div style="width:${Math.round(42 * esc)}px;margin-top:${Math.round(52 * esc)}px">${esfera('#D9A83C')}</div>
			<div style="width:${Math.round(32 * esc)}px;margin-top:${Math.round(18 * esc)}px">${esfera(MARCA.esmeralda)}</div>
		</div>
		<div style="position:absolute;top:${Math.round(h * 0.30)}px;right:${Math.round(w * 0.06)}px;width:${Math.round(70 * esc)}px;opacity:.13;pointer-events:none">${copo}</div>
		<div style="position:absolute;top:${Math.round(h * 0.09)}px;left:${Math.round(w * 0.045)}px;width:${Math.round(46 * esc)}px;opacity:.12;pointer-events:none">${copo}</div>
		<div style="position:absolute;bottom:${Math.round(h * 0.16)}px;left:${Math.round(w * 0.09)}px;width:${Math.round(60 * esc)}px;opacity:.10;pointer-events:none">${copo}</div>
		<div style="position:absolute;bottom:${Math.round(h * 0.30)}px;right:${Math.round(w * 0.14)}px;width:${Math.round(38 * esc)}px;opacity:.11;pointer-events:none">${copo}</div>
		<div style="position:absolute;top:${Math.round(h * 0.55)}px;left:${Math.round(w * 0.02)}px;width:${Math.round(30 * esc)}px;opacity:.09;pointer-events:none">${copo}</div>` : '';

	// año nuevo — fuegos artificiales: explosiones de líneas radiales con
	// núcleo + chispas sueltas. Zonas libres arriba/bordes, opacidad baja.
	const fuego = (color, size, op = 1) => `<svg viewBox="-52 -52 104 104" fill="none" style="width:${Math.round(size)}px;display:block;overflow:visible;opacity:${op}">
		<circle r="7" fill="${color}"/>
		${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="-17" x2="0" y2="-46" stroke="${color}" stroke-width="4.5" stroke-linecap="round" transform="rotate(${i * 30})"/>`).join('')}
	</svg>`;
	const chispa = (color, size, top, left, op) =>
		`<div style="position:absolute;top:${top};left:${left};width:${Math.round(size)}px;height:${Math.round(size)}px;border-radius:50%;background:${color};opacity:${op}"></div>`;
	const anioNuevoHtml = anioNuevo ? `
		<div style="position:absolute;top:${Math.round(h * 0.045)}px;right:${Math.round(w * 0.06)}px">${fuego('#D9A83C', 160 * esc)}</div>
		<div style="position:absolute;top:${Math.round(h * 0.42)}px;left:${Math.round(w * 0.02)}px">${fuego(MARCA.esmeralda, 100 * esc, .8)}</div>
		<div style="position:absolute;top:${Math.round(h * 0.30)}px;right:${Math.round(w * 0.04)}px">${fuego('#D64550', 80 * esc, .85)}</div>
		<div style="position:absolute;bottom:${Math.round(h * 0.10)}px;left:${Math.round(w * 0.04)}px">${fuego('#D9A83C', 70 * esc, .7)}</div>
		${chispa('#D9A83C', 14 * esc, '18%', '88%', .8)}${chispa(MARCA.esmeralda, 11 * esc, '24%', '80%', .7)}
		${chispa('#D64550', 10 * esc, '16%', '10%', .7)}${chispa('#D9A83C', 9 * esc, '46%', '4%', .6)}
		${chispa(MARCA.esmeralda, 12 * esc, '90%', '12%', .7)}${chispa('#D9A83C', 10 * esc, '86%', '90%', .7)}` : '';

	const animCss = anim ? `
		@keyframes sube { from { opacity:0; transform:translateY(36px) } to { opacity:1; transform:none } }
		@keyframes entra { from { opacity:0; transform:rotate(-4deg) translateY(70px) scale(.94) } to { opacity:1; transform:rotate(-4deg) } }
		@keyframes flota { 0%,100% { transform:rotate(-4deg) translateY(0) } 50% { transform:rotate(-4deg) translateY(-14px) } }
		@keyframes pop { from { opacity:0; transform:scale(.6) translateY(14px) } to { opacity:1 } }
		@keyframes outro { to { opacity:1 } }
		.badge { animation:sube .55s .15s both } .titulo { animation:sube .7s .35s both }
		.sub { animation:sube .7s .55s both } .bullets li, .items .item { animation:sube .5s both }
		.bullets li:nth-child(1), .items .item:nth-child(1){animation-delay:.9s}
		.bullets li:nth-child(2), .items .item:nth-child(2){animation-delay:1.1s}
		.bullets li:nth-child(3), .items .item:nth-child(3){animation-delay:1.3s}
		.items .item:nth-child(4){animation-delay:1.5s} .items .item:nth-child(5){animation-delay:1.7s}
		.mockup { animation:entra .9s .45s both, flota 5.5s 1.6s ease-in-out infinite }
		.float { animation:pop .5s both } .f1{animation-delay:1.1s} .f2{animation-delay:1.35s} .f3{animation-delay:1.6s}
		.stat { animation:sube .8s .5s both } .statpie { animation:sube .7s .8s both }
		.footer { animation:sube .7s 1.45s both }
		${dur ? `.outro { animation:outro .5s ${dur + 1.5}s both }` : ''}` : '';
	const outro = dur ? `
		<div class="outro"><div class="outro-in">
			<div class="word"><div style="height:${Math.round(h * 0.075)}px">${WORDMARK}</div></div>
			<div class="cta" style="margin-top:${Math.round(h * 0.03)}px">${cta} ${ARROW}</div>
		</div></div>` : '';

	const css = `
		* { margin:0; padding:0; box-sizing:border-box }
		@font-face { font-family:'Outfit'; src:url('/media/scripts/fixtures/Outfit-Bold.ttf'); font-weight:700 }
		body { width:${w}px; height:${h}px; overflow:hidden; font-family:'Outfit',sans-serif; color:${t.texto}; background:${t.bg} }
		.stage { width:100%; height:100%; padding:${padY}px ${padX}px; display:flex; flex-direction:column; position:relative }
		/* fondo fotográfico (escenas fal.ai) — banner: blanco sólido en la
		   zona del texto que se desvanece y deja la foto visible abajo;
		   las tarjetas/stat flotan SOBRE la foto como en un aviso real */
		.stage > *:not(.fondo) { position:relative }
		.fondo { position:absolute; inset:0; background:url('/media/${fondo}') center/cover no-repeat }
		.fondo::after { content:''; position:absolute; inset:0;
			background:linear-gradient(rgba(255,255,255,.97) 0%, rgba(255,255,255,.90) 30%, rgba(255,255,255,.30) 55%, rgba(255,255,255,.18) 72%, rgba(12,31,24,.30) 100%) }
		.datocard { display:flex; flex-direction:column; align-items:center; padding:${Math.round(46 * esc)}px ${Math.round(70 * esc)}px;
			border-radius:${Math.round(30 * esc)}px }
		/* ——— sobre foto: vidrio oscuro translúcido, no tarjetas blancas ——— */
		.confondo .item, .confondo .bullets li, .confondo .opc, .confondo .cajar, .confondo .float, .confondo .datocard {
			background:rgba(12,31,24,.55); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px);
			border:1px solid rgba(255,255,255,.22); box-shadow:0 ${Math.round(18 * esc)}px ${Math.round(40 * esc)}px rgba(0,0,0,.28); color:#fff }
		.confondo .item b { color:#fff }
		.confondo .item p { color:rgba(255,255,255,.78) }
		.confondo .item .num { background:rgba(14,159,110,.85); color:#fff }
		.confondo .bullets svg, .confondo .float .ck svg { color:#8BE3BF }
		.confondo .float .ck { background:rgba(14,159,110,.30); color:#8BE3BF }
		.confondo .opc .letra { background:${MARCA.esmeralda} }
		.confondo .opc.b .letra { background:rgba(255,255,255,.20); color:#fff }
		.confondo .cajar { border:2.5px dashed rgba(255,255,255,.45); color:rgba(255,255,255,.75) }
		.confondo .hint { color:rgba(255,255,255,.85) }
		.confondo .stat { color:#7BE0B6 }
		.confondo .stat em { color:#fff }
		.confondo .statpie { color:rgba(255,255,255,.88) }
		/* footer sobre la zona oscura de la foto — wordmark a blanco */
		.confondo .word svg { filter:brightness(0) invert(1) }
		/* textura de puntos sutil — sofisticación sin ruido */
		.stage::before { content:''; position:absolute; inset:0; pointer-events:none;
			background-image:radial-gradient(rgba(12,31,24,.10) 1.3px, transparent 1.3px);
			background-size:36px 36px;
			-webkit-mask-image:radial-gradient(58% 34% at 50% 55%, transparent 30%, #000 92%);
			mask-image:radial-gradient(58% 34% at 50% 55%, transparent 30%, #000 92%);
			opacity:.5 }
		.badge { display:inline-flex; align-items:center; padding:9px 22px; border-radius:999px; font-size:${Math.round(22 * esc)}px; font-weight:700; letter-spacing:3px; text-transform:uppercase; ${t.badge} }
		.titulo { margin-top:${Math.round(26 * esc)}px; font-size:${Math.round(80 * esc)}px; line-height:1.04; font-weight:700; letter-spacing:-2px; max-width:94% }
		/* el acento se lee como marcador de resaltador — editorial, plano */
		.titulo em { font-style:normal; color:${t.texto};
			background:linear-gradient(transparent 60%, rgba(14,159,110,.34) 60%, rgba(14,159,110,.34) 94%, transparent 94%) }
		.sub { margin-top:${Math.round(16 * esc)}px; font-size:${Math.round(29 * esc)}px; color:${t.sub}; line-height:1.35; max-width:88% }
		.cuerpo { flex:1; display:flex; align-items:center; justify-content:center; min-height:0 }
		.mockup { position:relative; flex-shrink:0 }
		/* tarjetas flotantes — los bullets como elementos de UI sobre el mockup */
		.float { position:absolute; display:flex; align-items:center; gap:${Math.round(11 * esc)}px;
			padding:${Math.round(13 * esc)}px ${Math.round(20 * esc)}px; border-radius:${Math.round(16 * esc)}px;
			background:#fff; border:1.5px solid #E0E9E3; box-shadow:0 ${Math.round(16 * esc)}px ${Math.round(38 * esc)}px rgba(12,31,24,.16);
			font-size:${Math.round(23 * esc)}px; font-weight:700; color:${MARCA.ink}; white-space:nowrap; z-index:3 }
		.float .ck { width:${Math.round(32 * esc)}px; height:${Math.round(32 * esc)}px; border-radius:50%;
			background:#DFF1E8; display:flex; align-items:center; justify-content:center; color:${MARCA.esmeraldaDark}; flex-shrink:0 }
		.float svg { width:${Math.round(17 * esc)}px; height:${Math.round(17 * esc)}px }
		.f1 { top:-5%; right:-7%; transform:rotate(2.2deg) }
		.f2 { bottom:9%; left:-9%; transform:rotate(-2deg) }
		.f3 { bottom:-5%; right:7%; transform:rotate(1.6deg) }
		.phone { position:relative; border:10px solid #1a2b22; border-radius:52px; overflow:hidden; background:#000; transform:rotate(-4deg);
			box-shadow:0 ${Math.round(40 * esc)}px ${Math.round(80 * esc)}px rgba(12,31,24,.28), 0 0 ${Math.round(110 * esc)}px ${t.brillo} }
		.phone .notch { position:absolute; top:12px; left:50%; transform:translateX(-50%); width:34%; height:22px; background:#1a2b22; border-radius:0 0 16px 16px; z-index:2 }
		.phone img, .phone video { width:100%; display:block }
		.browser { border-radius:16px; overflow:hidden; background:#000; transform:rotate(-2deg);
			box-shadow:0 ${Math.round(40 * esc)}px ${Math.round(84 * esc)}px rgba(12,31,24,.26), 0 0 ${Math.round(110 * esc)}px ${t.brillo} }
		.browser .bar { display:flex; align-items:center; gap:7px; padding:10px 15px; background:#1a2b22 }
		.browser .bar i { width:11px; height:11px; border-radius:50%; background:#3a5148 }
		.browser .bar i:first-child { background:${MARCA.esmeralda} }
		.browser .bar .bm { width:16px; height:16px; margin-left:10px; display:flex }
		.browser .bar .bm svg { width:100%; height:100% }
		.browser .bar span { margin-left:9px; font-size:14px; color:${MARCA.grayAl}; letter-spacing:.4px }
		.browser img, .browser video { width:100%; display:block }
		/* chips — solo cuando la pieza no tiene mockup (lista/dato) */
		.bullets { list-style:none; display:flex; flex-wrap:wrap; gap:${Math.round(13 * esc)}px; justify-content:center; margin-bottom:${Math.round(22 * esc)}px }
		.bullets li { display:flex; align-items:center; gap:11px; padding:${Math.round(13 * esc)}px ${Math.round(22 * esc)}px; border-radius:999px; font-size:${Math.round(24 * esc)}px; font-weight:700; ${t.chip} }
		.bullets svg { width:${Math.round(22 * esc)}px; height:${Math.round(22 * esc)}px; color:${t.punto}; flex-shrink:0 }
		/* lista numerada — tarjetas blancas con número en círculo esmeralda */
		.items { flex:1; display:flex; flex-direction:column; justify-content:center; gap:${Math.round(18 * esc)}px; min-height:0 }
		.item { display:flex; align-items:center; gap:${Math.round(22 * esc)}px; ${t.chip}; padding:${Math.round(20 * esc)}px ${Math.round(28 * esc)}px; border-radius:${Math.round(22 * esc)}px }
		.item .num { display:flex; align-items:center; justify-content:center; width:${Math.round(58 * esc)}px; height:${Math.round(58 * esc)}px;
			border-radius:50%; background:#DFF1E8; font-size:${Math.round(26 * esc)}px; font-weight:700; color:${MARCA.esmeraldaDark}; flex-shrink:0 }
		.item b { font-size:${Math.round(30 * esc)}px; line-height:1.2 }
		.item p { font-size:${Math.round(24 * esc)}px; color:${t.sub}; margin-top:4px; line-height:1.3 }
		/* dato — stat gigante + barra de acento */
		.dato { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:0 }
		.stat { font-size:${Math.round(210 * esc)}px; font-weight:700; letter-spacing:-6px; line-height:1; color:${t.acento} }
		.stat em { font-style:normal; color:${t.texto} }
		.statbar { width:${Math.round(190 * esc)}px; height:${Math.round(9 * esc)}px; border-radius:999px; background:${MARCA.esmeralda}; margin-top:${Math.round(26 * esc)}px }
		.statpie { margin-top:${Math.round(20 * esc)}px; font-size:${Math.round(34 * esc)}px; color:${t.sub}; text-align:center; max-width:82%; line-height:1.3 }
		/* encuesta / pregunta — formatos interactivos de historia (9:16) */
		.enc { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:${Math.round(30 * esc)}px; min-height:0 }
		.opc { display:flex; align-items:center; gap:${Math.round(24 * esc)}px; width:86%; ${t.chip}; padding:${Math.round(30 * esc)}px ${Math.round(36 * esc)}px; border-radius:${Math.round(28 * esc)}px; font-size:${Math.round(40 * esc)}px; font-weight:700 }
		.opc .letra { display:flex; align-items:center; justify-content:center; width:${Math.round(70 * esc)}px; height:${Math.round(70 * esc)}px; border-radius:50%; background:${MARCA.esmeralda}; color:#fff; font-size:${Math.round(30 * esc)}px; flex-shrink:0 }
		.opc.b .letra { background:${MARCA.ink} }
		.hint { font-size:${Math.round(25 * esc)}px; color:${t.sub}; letter-spacing:.6px }
		.cajar { width:86%; display:flex; align-items:center; justify-content:space-between; gap:18px; background:#fff; border:2.5px dashed ${MARCA.grayAl}; border-radius:999px; padding:${Math.round(28 * esc)}px ${Math.round(16 * esc)}px ${Math.round(28 * esc)}px ${Math.round(46 * esc)}px; font-size:${Math.round(30 * esc)}px; color:${t.sub} }
		.cajar .env { display:flex; align-items:center; justify-content:center; width:${Math.round(60 * esc)}px; height:${Math.round(60 * esc)}px; border-radius:50%; background:${MARCA.esmeralda}; color:#fff; flex-shrink:0 }
		.cajar .env svg { width:${Math.round(26 * esc)}px; height:${Math.round(26 * esc)}px }
		.footer { margin-top:auto; display:flex; align-items:center; justify-content:space-between }
		.word { display:flex }
		.word svg { height:${Math.round(46 * esc)}px; width:auto; display:block }
		.cta { display:inline-flex; align-items:center; gap:12px; font-size:${Math.round(28 * esc)}px; font-weight:700; padding:${Math.round(18 * esc)}px ${Math.round(36 * esc)}px; border-radius:999px; ${t.cta} }
		.outro { position:absolute; inset:0; opacity:0; display:flex; align-items:center; justify-content:center;
			background:linear-gradient(158deg, ${MARCA.bone} 0%, #fff 100%) }
		.outro-in { display:flex; flex-direction:column; align-items:center }
		.outro .word svg { height:100%; width:auto }
		.outro .cta { background:${MARCA.esmeralda}; color:#fff }`;

	return `<!doctype html><html><head><meta charset="utf-8"><style>${css}${animCss}</style></head><body>
		<div class="stage${fondo ? ' confondo' : ''}">
			${fondo ? `<div class="fondo"></div>` : ''}
			${navidadHtml}
			${anioNuevoHtml}
			<div><span class="badge">${badge}</span></div>
			<h1 class="titulo">${tituloHtml}</h1>
			${sub ? `<p class="sub">${sub}</p>` : ''}
			${cuerpo + bulletsHtml}
			<div class="footer">
				<div class="word">${WORDMARK}</div>
				<div class="cta">${cta} ${ARROW}</div>
			</div>
			${outro}
		</div>
	</body></html>`;
}

// ---------- plantilla documento — póster corporativo oscuro ----------
// Ink profundo + brillo esmeralda, tipografía bone gigante con acento
// subrayado. La captura (si hay) va en marco browser recto; el contenido
// puede ser `filas` (planilla sobre vidrio oscuro), `stat` (dato enorme)
// o `items` (filas numeradas con regla).
// serie: kicker pequeño ("MULTI-MONEDA") · num: folio ("N° 04")
// filas: ['Etiqueta|Valor', ...]; prefijo '**' = fila total en esmeralda
export function documentoHTML({ serie = 'ALERU', num = '', titulo, acento, sub = '', filas = [], stat = '', statPie = '', items = [], shot = null, shotCaption = '', cta = 'aleruapp.com', w = 1080, h = 1350, anim = false, sync = null, fondo = null }) {
	const esc = h / 1350;
	const padX = Math.round(w * 0.075), padY = Math.round(h * 0.05);
	const tituloHtml = acento ? titulo.replace(acento, `<em>${acento}</em>`) : titulo;
	const statHtml = acento ? stat.replace(acento, `<em>${acento}</em>`) : stat;

	const filasHtml = filas.length ? `<div class="planilla">${filas.map((f) => {
		const total = f.startsWith('**');
		const [l, v] = (total ? f.slice(2) : f).split('|');
		return `<div class="fila${total ? ' total' : ''}"><span>${l}</span><b>${v ?? ''}</b></div>`;
	}).join('')}</div>` : '';

	const itemsHtml = items.length ? `<div class="expediente">${items.map((it, i) => {
		const [tt, dd] = it.split('|');
		return `<div class="xitem"><span class="xnum">${String(i + 1).padStart(2, '0')}</span><div><b>${tt}</b>${dd ? `<p>${dd}</p>` : ''}</div></div>`;
	}).join('')}</div>` : '';

	const statHtmlBlock = stat ? `<div class="statwrap"><div class="statx">${statHtml}</div>${statPie ? `<div class="statpiex">${statPie}</div>` : ''}</div>` : '';

	const figura = shot ? `<figure class="fig">
		<div class="figbar"><i></i><i></i><i></i><span>demo.aleruapp.com</span></div>
		<img src="/media/${shot}" alt="">
		${shotCaption ? `<figcaption>${shotCaption}</figcaption>` : ''}
	</figure>` : '';

	const css = `
		* { margin:0; padding:0; box-sizing:border-box }
		@font-face { font-family:'Outfit'; src:url('/media/scripts/fixtures/Outfit-Bold.ttf'); font-weight:700 }
		body { width:${w}px; height:${h}px; overflow:hidden; font-family:'Outfit',sans-serif;
			color:#F4F1EA;
			background:
				radial-gradient(85% 55% at 100% -5%, rgba(14,159,110,.42), transparent 58%),
				radial-gradient(60% 45% at -10% 108%, rgba(14,159,110,.22), transparent 60%),
				linear-gradient(158deg, #123526 0%, #0C1F18 68%) }
		.fondo { position:absolute; inset:0; background:url('/media/${fondo}') center/cover no-repeat }
		.fondo::after { content:''; position:absolute; inset:0;
			background:
				radial-gradient(85% 55% at 100% -5%, rgba(14,159,110,.35), transparent 58%),
				linear-gradient(rgba(12,31,24,.88) 0%, rgba(12,31,24,.80) 45%, rgba(12,31,24,.62) 70%, rgba(12,31,24,.78) 100%) }
		.stage > *:not(.fondo) { position:relative }
		.stage { width:100%; height:100%; padding:${padY}px ${padX}px; display:flex; flex-direction:column; position:relative }
		.mast { display:flex; align-items:center; justify-content:space-between }
		.mast .word svg { height:${Math.round(38 * esc)}px; width:auto; display:block; filter:brightness(0) invert(1) }
		.mast .folio { font-size:${Math.round(19 * esc)}px; letter-spacing:2.5px;
			text-transform:uppercase; color:rgba(244,241,234,.55); font-family:'Segoe UI',system-ui,sans-serif }
		.kicker { margin-top:${Math.round(52 * esc)}px; font-size:${Math.round(22 * esc)}px; font-weight:700;
			letter-spacing:4.5px; text-transform:uppercase; color:#7BE0B6 }
		.titulo { margin-top:${Math.round(20 * esc)}px; font-size:${Math.round(82 * esc)}px;
			line-height:1.06; font-weight:700; letter-spacing:-2.5px; max-width:97% }
		.titulo em { font-style:normal; color:#fff;
			background:linear-gradient(transparent 68%, rgba(14,159,110,.65) 68%, rgba(14,159,110,.65) 96%, transparent 96%) }
		.sub { margin-top:${Math.round(22 * esc)}px; font-size:${Math.round(28 * esc)}px;
			color:rgba(244,241,234,.68); line-height:1.45; max-width:88%;
			font-family:'Segoe UI',system-ui,sans-serif }
		/* planilla — vidrio oscuro, filas a regla */
		.planilla { margin-top:auto; margin-bottom:auto;
			background:rgba(6,17,12,.55); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px);
			border:1px solid rgba(139,227,191,.22); border-radius:${Math.round(20 * esc)}px;
			padding:${Math.round(8 * esc)}px ${Math.round(30 * esc)}px;
			box-shadow:0 ${Math.round(30 * esc)}px ${Math.round(60 * esc)}px rgba(0,0,0,.35) }
		.fila { display:flex; align-items:baseline; justify-content:space-between; gap:24px;
			padding:${Math.round(21 * esc)}px 0;
			border-bottom:1px solid rgba(244,241,234,.14);
			font-size:${Math.round(27 * esc)}px }
		.fila:last-child { border-bottom:none }
		.fila span { color:rgba(244,241,234,.72); font-family:'Segoe UI',system-ui,sans-serif }
		.fila b { font-weight:700; font-variant-numeric:tabular-nums; white-space:nowrap; color:#fff }
		.fila.total { margin:0 -${Math.round(30 * esc)}px; padding:${Math.round(22 * esc)}px ${Math.round(30 * esc)}px;
			background:${MARCA.esmeralda}; border-bottom:none;
			border-radius:0 0 ${Math.round(19 * esc)}px ${Math.round(19 * esc)}px; font-size:${Math.round(28 * esc)}px }
		.fila.total span { color:rgba(255,255,255,.85) }
		.fila.total b { color:#fff }
		/* expediente — items numerados con regla */
		.expediente { margin-top:auto; margin-bottom:auto }
		.xitem { display:flex; gap:${Math.round(26 * esc)}px; align-items:baseline;
			padding:${Math.round(26 * esc)}px 0; border-bottom:1px solid rgba(244,241,234,.16) }
		.xitem:first-child { border-top:1.5px solid rgba(139,227,191,.4) }
		.xnum { font-size:${Math.round(24 * esc)}px; font-weight:700; color:#7BE0B6;
			font-variant-numeric:tabular-nums; flex-shrink:0 }
		.xitem b { font-size:${Math.round(31 * esc)}px; font-weight:700; line-height:1.25; display:block; color:#fff }
		.xitem p { margin-top:7px; font-size:${Math.round(24 * esc)}px; color:rgba(244,241,234,.62);
			line-height:1.35; font-family:'Segoe UI',system-ui,sans-serif }
		/* dato — stat protagonista */
		.statwrap { margin-top:auto; margin-bottom:auto; text-align:center }
		.statx { font-size:${Math.round(215 * esc)}px; font-weight:700; letter-spacing:-7px;
			line-height:1; color:#fff }
		.statx em { font-style:normal; color:#7BE0B6 }
		.statpiex { margin-top:${Math.round(26 * esc)}px; font-size:${Math.round(28 * esc)}px;
			color:rgba(244,241,234,.68); line-height:1.4; max-width:80%;
			margin-left:auto; margin-right:auto; font-family:'Segoe UI',system-ui,sans-serif }
		/* figura — browser recto */
		.fig { margin-top:auto; margin-bottom:auto; border-radius:${Math.round(18 * esc)}px;
			overflow:hidden; border:1px solid rgba(139,227,191,.25);
			box-shadow:0 ${Math.round(35 * esc)}px ${Math.round(70 * esc)}px rgba(0,0,0,.45) }
		.figbar { display:flex; align-items:center; gap:8px; padding:${Math.round(11 * esc)}px ${Math.round(16 * esc)}px; background:#1a2b22 }
		.figbar i { width:${Math.round(11 * esc)}px; height:${Math.round(11 * esc)}px; border-radius:50%; background:#3a5148 }
		.figbar i:first-child { background:${MARCA.esmeralda} }
		.figbar span { margin-left:8px; font-size:${Math.round(15 * esc)}px; color:${MARCA.grayAl};
			font-family:'Segoe UI',system-ui,sans-serif }
		.fig img { width:100%; display:block }
		.fig figcaption { padding:${Math.round(12 * esc)}px ${Math.round(16 * esc)}px;
			font-size:${Math.round(19 * esc)}px; color:rgba(244,241,234,.6); background:#0e261b;
			font-family:'Segoe UI',system-ui,sans-serif }
		/* pie */
		.pie { margin-top:auto; display:flex; align-items:center; justify-content:space-between }
		.pie .url { display:inline-flex; align-items:center; gap:${Math.round(12 * esc)}px;
			font-size:${Math.round(28 * esc)}px; font-weight:700; color:#fff;
			background:${MARCA.esmeralda}; border-radius:999px;
			padding:${Math.round(17 * esc)}px ${Math.round(34 * esc)}px }
		.pie .url svg { width:${Math.round(22 * esc)}px; height:${Math.round(22 * esc)}px }
		.pie .nota { font-size:${Math.round(19 * esc)}px; color:rgba(244,241,234,.5);
			letter-spacing:1.5px; text-transform:uppercase; font-family:'Segoe UI',system-ui,sans-serif }`;

	const dSync = (sel, def) => (sync && sync[sel] != null ? sync[sel] : def);
	// dos delays por elemento: entrada (sync con la voz) + barrido de brillo
	// que recorre las filas en loop mientras la narración explica
	const genSync = (sel, key, n) => Array.from({ length: n }, (_, i) => {
		const ent = dSync(`${key}${i}`, 1.05 + i * 0.3);
		const bar = sync && sync.zoom ? `, ${(ent + 1 + i * 0.8).toFixed(2)}s` : '';
		return `${sel}:nth-child(${i + 1}) { animation-delay:${ent}s${bar} }`;
	}).join('\n');
	const filaSync = genSync('.fila', 'f', filas.length);
	const itemSync = genSync('.xitem', 'x', items.length);
	const animCss = anim ? `
		@keyframes aparece { from { opacity:0; transform:translateY(26px) } to { opacity:1; transform:none } }
		@keyframes push { from { transform:scale(1) } to { transform:scale(1.045) } }
		${sync && sync.zoom ? `.stage { animation:push ${sync.zoom}s ease-out both; transform-origin:50% 42% }` : ''}
		.mast { animation:aparece .5s ${dSync('mast', 0.05)}s both }
		.kicker { animation:aparece .5s ${dSync('kicker', 0.25)}s both }
		.titulo { animation:aparece .65s ${dSync('titulo', 0.4)}s both }
		.sub { animation:aparece .6s ${dSync('sub', 0.6)}s both }
		.planilla, .expediente, .statwrap, .fig { animation:aparece .5s ${dSync('caja', 0.8)}s both }
		@keyframes brilla { 0%,100% { background:transparent } 50% { background:rgba(14,159,110,.16) } }
		.fila, .xitem { animation:aparece .55s both, brilla 4.8s ease-in-out infinite }
		${filaSync}${itemSync}
		.statx { animation:aparece .8s ${dSync('stat', 0.9)}s both }
		.pie { animation:aparece .6s ${dSync('pie', 2.9)}s both }` : '';

	return `<!doctype html><html><head><meta charset="utf-8"><style>${css}${animCss}</style></head><body>
		<div class="stage">
			${fondo ? `<div class="fondo"></div>` : ''}
			<div class="mast">
				<div class="word">${WORDMARK}</div>
				<div class="folio">${num ? `Documento ${num}` : ''}</div>
			</div>
			<div class="kicker">${serie}</div>
			<h1 class="titulo">${tituloHtml}</h1>
			${sub ? `<p class="sub">${sub}</p>` : ''}
			${filasHtml}${itemsHtml}${statHtmlBlock}${figura}
			<div class="pie"><span class="url">${cta} ${ARROW}</span><span class="nota">El sistema para tu negocio</span></div>
		</div>
	</body></html>`;
}
