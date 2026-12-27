// demo-narrada.mjs — el video demo guiado de aleruapp.com/demo (1600×900).
// Estructura: tarjeta intro → por capítulo [tarjeta + clip grabado con
// narración Sebastián y subtítulos] → tarjeta final con CTA + voz de cierre.
// Los clips salen de video.mjs (web/video/*.webm, fixtures sin backend).
// Salida: web/video/demo-narrada.mp4 + copia a aleru-hq/web/static/videos/
// Uso: node demo-narrada.mjs [--solo 1,3]  (capítulos sueltos)
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { chromium } from 'playwright-core';
import { FFMPEG, duracion } from './lib-social.mjs';

// rutas RELATIVAS — el filtro subtitles de ffmpeg rompe con 'C:/'
const RAIZ = '.';
const OUT = `./web/video`;
const TEMP = `./social/temp/demo`;
const WEB_VIDEOS = `../aleru-hq/frontend/web/static/videos`;
mkdirSync(TEMP, { recursive: true });
mkdirSync(WEB_VIDEOS, { recursive: true });

const VOZ = 'es-VE-SebastianNeural';
const RATE = '-8%';
const FADE = 0.4;
const CARD_D = 2.2;

// ---------- capítulos ----------
// clip = web/video/<clip>.webm · card = título del capítulo ·
// guion = lo que narra Sebastián sobre el clip
const CAPS = [
	{
		clip: 'apertura-turno', card: 'Abrir el día',
		guion: 'El día empieza abriendo la jornada y declarando el fondo de cada caja — en bolívares, dólares o euros.'
	},
	{
		clip: 'venta-tpv', card: 'Cobrar en cualquier moneda',
		guion: 'Una venta completa: productos del catálogo, nota para cocina, cliente — y cobro en la moneda que te paguen. Todo sin salir de la pantalla.'
	},
	{
		clip: 'venta-fiado', card: 'Fiado con control',
		guion: 'El fiado queda en la cuenta del cliente, no en un cuaderno. Y para el cajero, pide autorización de supervisor con su PIN.'
	},
	{
		clip: 'comanda-estaciones', card: 'Comandas a las estaciones',
		guion: 'La comanda llega sola a cocina o despacho — la estación la marca por ítem y la entrega. Sin papelitos, sin gritos.'
	},
	{
		clip: 'panel-turno', card: 'El turno bajo control',
		guion: 'El cajero ve su panel del turno: ventas, tickets y el cuadre parcial — protegido con PIN de supervisor.'
	},
	{
		clip: 'cuadre-jornada', card: 'El cuadre cuadra solo',
		guion: 'Y al cierre, la conciliación de jornada: pagos por método, efectivo esperado y cada descuadre con su evidencia. La caja cuadra sola.'
	}
];

const soloArg = process.argv.includes('--solo')
	? process.argv[process.argv.indexOf('--solo') + 1].split(',').map(Number)
	: null;

// ---------- tarjetas (por código — cero texto de IA) ----------
const logoSvg = readFileSync(`${RAIZ}/brand/logo-wordmark.svg`, 'utf8')
	.replaceAll('#0C1F18', '#E8F5EF').replaceAll('#0c1f18', '#E8F5EF');
const logoB64 = Buffer.from(logoSvg).toString('base64');

const cardHtml = (titulo, sub, esFinal = false) => `<!doctype html><html><head><meta charset="utf-8"><style>
* { margin:0; box-sizing:border-box }
body { width:1600px; height:900px; background:radial-gradient(ellipse at 50% 42%, #14493a 0%, #0C1F18 68%);
	display:flex; flex-direction:column; align-items:center; justify-content:center;
	font-family:'Segoe UI',system-ui,sans-serif; overflow:hidden }
.logo { height:${esFinal ? 150 : 62}px; margin-bottom:${esFinal ? 70 : 46}px; opacity:0; animation:in .5s ease-out .1s forwards }
.tit { color:#fff; font-size:${esFinal ? 64 : 78}px; font-weight:800; text-align:center; line-height:1.15;
	opacity:0; transform:translateY(30px); animation:sube .6s cubic-bezier(.2,.9,.3,1.1) .35s forwards }
.sub { color:#9fb8ad; font-size:${esFinal ? 44 : 34}px; margin-top:26px; text-align:center;
	opacity:0; animation:in .5s ease-out .8s forwards }
.url { color:#0E9F6E; font-size:52px; font-weight:700; margin-top:34px; letter-spacing:1px;
	opacity:0; animation:in .5s ease-out .8s forwards }
.regla { width:0; height:7px; background:#0E9F6E; border-radius:4px; margin-top:34px;
	animation:regla .5s ease-out 1s forwards }
@keyframes in { to { opacity:1 } }
@keyframes sube { to { opacity:1; transform:translateY(0) } }
@keyframes regla { to { width:180px } }
</style></head><body>
<img class="logo" src="data:image/svg+xml;base64,${logoB64}">
${titulo ? `<div class="tit">${titulo}</div>` : ''}
${sub ? `<div class="sub">${sub}</div>` : ''}
${esFinal ? '<div class="url">aleruapp.com</div><div class="regla"></div>' : '<div class="regla"></div>'}
</body></html>`;

const grabarCard = async (browser, nombre, titulo, sub, esFinal = false, dur = CARD_D) => {
	const dest = `${TEMP}/card-${nombre}.mp4`;
	if (existsSync(dest)) return dest;
	const ctx = await browser.newContext({
		viewport: { width: 1600, height: 900 },
		recordVideo: { dir: TEMP, size: { width: 1600, height: 900 } }
	});
	const p = await ctx.newPage();
	const antes = new Set(readdirSync(TEMP));
	await p.setContent(cardHtml(titulo, sub, esFinal), { waitUntil: 'load' });
	await p.evaluate(() => document.fonts.ready);
	await p.waitForTimeout(dur * 1000 + 350);
	await ctx.close();
	const webm = readdirSync(TEMP).filter((x) => x.endsWith('.webm') && !antes.has(x)).pop();
	renameSync(`${TEMP}/${webm}`, `${TEMP}/.c-${nombre}.webm`);
	// pista de audio silenciosa — la cadena de montaje exige audio en TODOS
	execFileSync(FFMPEG, ['-y', '-v', 'error', '-i', `${TEMP}/.c-${nombre}.webm`,
		'-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=48000:cl=stereo',
		'-map', '0:v', '-map', '1:a', '-t', String(dur),
		'-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', dest], { stdio: 'pipe' });
	unlinkSync(`${TEMP}/.c-${nombre}.webm`);
	return dest;
};

// ---------- segmento: clip + narración + subtítulos ----------
const srtTime = (ms) => {
	const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
	const m = String(Math.floor(ms / 60000) % 60).padStart(2, '0');
	const s = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
	return `${h}:${m}:${s},${String(Math.round(ms % 1000)).padStart(3, '0')}`;
};

// el clip arranca con el splash "CARGANDO" (blanco uniforme) — detecta el
// primer frame denso (stdev>12 tras 0.15s) y recorta ahí
const detectarCorte = (clip) => {
	const r = spawnSync(FFMPEG, ['-t', '6', '-i', clip, '-vf', 'showinfo',
		'-an', '-f', 'null', '-'], { encoding: 'utf8' });
	const lineas = (r.stderr || '').split('\n');
	for (const l of lineas) {
		const t = l.match(/pts_time:([0-9.]+)/);
		const s = l.match(/stdev:\[([0-9.]+)/);
		if (t && s && parseFloat(t[1]) > 0.15 && parseFloat(s[1]) > 12)
			return parseFloat(t[1]);
	}
	return 0;
};

const segmento = (i, cap) => {
	const clip = `${OUT}/${cap.clip}.webm`;
	const dest = `${TEMP}/seg-${i}.mp4`;
	const mp3 = `${TEMP}/voz-${i}.mp3`;
	const srt = `${TEMP}/voz-${i}.srt`;
	execFileSync('edge-tts', ['--voice', VOZ, '--rate', RATE, '--text', cap.guion,
		'--write-media', mp3, '--write-subtitles', srt], { stdio: 'pipe' });
	const ini = 700; // la narración entra a los 0.7s del segmento
	const dVoz = duracion(mp3);
	const corte = detectarCorte(clip);
	const dClip = duracion(clip) - corte;
	// si la voz excede el clip, el último frame se congela hasta que termine
	const hold = Math.max(0, ini / 1000 + dVoz + 0.5 - dClip);
	const d = dClip + hold;
	writeFileSync(srt, `1\n${srtTime(ini)} --> ${srtTime(ini + dVoz * 1000)}\n${cap.guion}\n`);
	const subs = `subtitles='${srt.replace(/\\/g, '/')}':force_style='FontSize=15,PrimaryColour=&HFFFFFF,BorderStyle=4,BackColour=&H96000000,Outline=0,Shadow=0,MarginV=34,Alignment=2'`;
	const args = ['-y', '-v', 'error', '-ss', String(corte), '-i', clip, '-i', mp3,
		'-f', 'lavfi', '-t', String(d), '-i', 'anullsrc=r=48000:cl=stereo'];
	let vchain;
	if (hold > 0) {
		// tpad no clona con estos webm — se extrae el último frame y se concatena
		const png = `${TEMP}/last-${i}.png`;
		execFileSync(FFMPEG, ['-y', '-v', 'error', '-ss', (corte + dClip - 0.05).toFixed(2),
			'-i', clip, '-frames:v', '1', png], { stdio: 'pipe' });
		args.push('-loop', '1', '-framerate', '30', '-t', hold.toFixed(2), '-i', png);
		vchain = `[0:v]settb=AVTB,fps=30,scale=1600:900[v0];[3:v]settb=AVTB,fps=30,scale=1600:900[v1];` +
			`[v0][v1]concat=n=2:v=1:a=0,${subs}[v];`;
	} else {
		vchain = `[0:v]settb=AVTB,fps=30,scale=1600:900,${subs}[v];`;
	}
	execFileSync(FFMPEG, [...args,
		'-filter_complex',
		vchain + `[1:a]adelay=${ini}|${ini}[n];[2:a][n]amix=inputs=2:duration=first[a]`,
		'-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
		'-c:a', 'aac', '-t', String(d), dest], { stdio: 'pipe' });
	return dest;
};

// ---------- montaje ----------
const main = async () => {
	const browser = await chromium.launch({ headless: true });
	const caps = CAPS.map((c, i) => ({ ...c, i })).filter((c) => !soloArg || soloArg.includes(c.i + 1));
	const segs = [];
	// intro
	segs.push(await grabarCard(browser, 'intro', 'La demo guiada', 'Así se trabaja un día en aleru'));
	for (const c of caps) {
		segs.push(await grabarCard(browser, `cap${c.i}`, `${c.i + 1} · ${c.card}`, null));
		segs.push(segmento(c.i, c));
	}
	// cierre — end-card + la voz de marca del avatar (mezclada en el montaje)
	const fin = await grabarCard(browser, 'fin', null, 'tu negocio en orden', true, 3.4);
	segs.push(fin);
	await browser.close();

	// cadena de xfades — todos los segmentos traen pista de audio
	const insumos = [];
	const durs = segs.map((s) => duracion(s));
	segs.forEach((s) => insumos.push('-i', s));
	insumos.push('-i', `${RAIZ}/social/avatar/cierre-sebastian.mp3`); // input n = voz de cierre
	const n = segs.length;
	let chain = '';
	for (let i = 0; i < n; i++) chain += `[${i}:v]settb=AVTB,fps=30[v${i}];`;
	// audios: estéreo normalizado; en la tarjeta final entra la voz de marca a 0.6s
	for (let i = 0; i < n - 1; i++) chain += `[${i}:a]aformat=channel_layouts=stereo[a${i}];`;
	chain += `[${n}:a]adelay=600|600[cv];[${n - 1}:a][cv]amix=inputs=2:duration=first[a${n - 1}];`;
	let off = 0, lastV = 'v0', lastA = 'a0';
	for (let i = 1; i < n; i++) {
		off += durs[i - 1] - FADE;
		chain += `[${lastV}][v${i}]xfade=transition=fade:duration=${FADE}:offset=${off.toFixed(3)}[vx${i}];` +
			`[${lastA}][a${i}]acrossfade=d=${FADE}[ax${i}];`;
		lastV = `vx${i}`; lastA = `ax${i}`;
	}
	const total = durs.reduce((a, d) => a + d, 0) - FADE * (n - 1);
	const dest = `${OUT}/demo-narrada.mp4`;
	execFileSync(FFMPEG, ['-y', '-v', 'error', ...insumos, '-filter_complex', chain,
		'-map', `[${lastV}]`, '-map', `[${lastA}]`, '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
		'-c:a', 'aac', '-t', total.toFixed(3), dest], { stdio: 'pipe' });
	copyFileSync(dest, `${WEB_VIDEOS}/demo-narrada.mp4`);
	console.log(`\n✓ demo-narrada.mp4 (${duracion(dest).toFixed(1)}s) → web/video/ + aleru-hq web/static/videos/`);
};
await main();
