// Piloto historias/reels animados — documento oscuro + música + voz sincronizada
import { chromium } from 'playwright-core';
import { mkdirSync, readdirSync, renameSync, unlinkSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { iniciarMedia, documentoHTML, FFMPEG, duracion } from './lib-social.mjs';

const OUT = './social/temp';
const TEMP = './social/temp';
mkdirSync(OUT, { recursive: true });
const VOZ = 'es-VE-SebastianNeural';
const RATE = '-8%';
const MUSICA = 'social/audio/close-up-tech.mp3';
const CIERRE = 'aleru, tu negocio en orden.';

// ---------- sync palabra→tiempo (SRT por frases, interpolado por palabra)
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
// segundo en que aparece `palabra` dentro de su cue (interpola por posición)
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

const PIEZAS = [
	{
		nombre: 'story-multimoneda', tipo: 'historia', dur: 6, musica: true,
		opts: {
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
			]
		}
	},
	{
		nombre: 'reel-multimoneda', tipo: 'reel', musica: true,
		guion: 'En tu negocio cobras en dólares, bolívares y hasta euros — a veces en la misma venta. aleru documenta cada pago en su moneda, a la tasa del día, con el I G T F calculado solo. Un solo cierre de caja. Cero cuentas a mano.',
		// cada fila aparece cuando la voz nombra su moneda/concepto
		anclas: { f0: 'dólares', f1: 'bolívares', f2: 'euros', f3: 'I G T F', f4: 'cierre', pie: 'cuentas' },
		opts: {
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
			]
		}
	},
	{
		nombre: 'reel-fiscal', tipo: 'reel', musica: true,
		guion: 'Tu punto de venta también emite factura fiscal legal. Número de control automático, imprenta digital autorizada por el SENIAT, y libros de ventas incluidos. Sin software extra. Sin costo adicional.',
		anclas: { x0: 'control', x1: 'libros', x2: 'extra', pie: 'adicional' },
		opts: {
			serie: 'Fiscal · SENIAT', num: 'N° 02',
			titulo: 'Factura fiscal legal desde tu propio punto de venta',
			acento: 'legal',
			sub: 'Número de control, imprenta digital autorizada y libros de ventas — sin software extra.',
			items: [
				'Número de control automático|Cada documento sale correlativo y válido ante el SENIAT',
				'Libros de ventas incluidos|El libro fiscal se genera solo, listo para declarar',
				'Sin costo adicional|La facturación fiscal viene en todos los planes'
			]
		}
	}
];

// 1) TTS + SRT — la voz define duración y el sync de la animación
for (const pz of PIEZAS) {
	if (!pz.guion) continue;
	const vozMp3 = `${TEMP}/.${pz.nombre}-voz.mp3`;
	const vozSrt = `${TEMP}/.${pz.nombre}-voz.srt`;
	const cierreMp3 = `${TEMP}/.${pz.nombre}-cierre.mp3`;
	execFileSync('edge-tts', ['--voice', VOZ, '--rate', RATE, '--text', pz.guion,
		'--write-media', vozMp3, '--write-subtitles', vozSrt], { stdio: 'pipe' });
	execFileSync('edge-tts', ['--voice', VOZ, '--rate', RATE, '--text', CIERRE, '--write-media', cierreMp3], { stdio: 'pipe' });
	const iniVoz = 1.0, dVoz = duracion(vozMp3), dCierre = duracion(cierreMp3);
	pz.vozMp3 = vozMp3; pz.cierreMp3 = cierreMp3;
	pz.iniVoz = iniVoz;
	pz.iniCierre = iniVoz + dVoz + 0.7;
	pz.dur = Math.ceil((pz.iniCierre + dCierre + 1.6) * 2) / 2;
	// sync: cada elemento entra cuando su palabra ancla suena (offset iniVoz)
	const cues = parseSrt(vozSrt);
	pz.sync = { mast: 0.05, kicker: 0.25, titulo: 0.45, sub: 0.7, caja: iniVoz + 0.4, zoom: pz.dur };
	for (const [el, palabra] of Object.entries(pz.anclas ?? {})) {
		const t = tiempoPalabra(cues, palabra);
		if (t != null) pz.sync[el] = +(iniVoz + t - 0.25).toFixed(2); // entra 0.25s antes de la palabra
	}
	console.log(`${pz.nombre}: voz ${dVoz.toFixed(1)}s → dur ${pz.dur}s · sync`, JSON.stringify(pz.sync));
}

// 2) video + 3) mezcla
const docs = new Map();
const { srv, url: base } = await iniciarMedia(docs);
const browser = await chromium.launch({ channel: 'chrome', headless: true });

for (const pz of PIEZAS) {
	docs.set(`/p/${pz.nombre}`, documentoHTML({ ...pz.opts, w: 1080, h: 1920, anim: true, sync: pz.sync }));
	const ctx = await browser.newContext({
		viewport: { width: 1080, height: 1920 },
		recordVideo: { dir: TEMP, size: { width: 1080, height: 1920 } }
	});
	const p = await ctx.newPage();
	const antes = new Set(readdirSync(TEMP));
	await p.goto(`${base}/p/${pz.nombre}`, { waitUntil: 'networkidle' });
	await p.evaluate(() => document.fonts.ready);
	await p.waitForTimeout((pz.dur + 1) * 1000);
	await ctx.close();
	const webm = readdirSync(TEMP).filter((x) => x.endsWith('.webm') && !antes.has(x)).pop();
	if (!webm) { console.log(`${pz.nombre}: sin webm`); continue; }
	renameSync(`${TEMP}/${webm}`, `${TEMP}/.pv-${pz.nombre}.webm`);
	const src = `${TEMP}/.pv-${pz.nombre}.webm`;
	const dest = `${OUT}/${pz.nombre}.mp4`;

	const filtros = [`[1:a]atrim=duration=${pz.dur},volume=0.20,afade=t=out:st=${(pz.dur - 1.4).toFixed(1)}:d=1.4[mus]`];
	const inputs = ['-i', src, '-i', MUSICA];
	if (pz.vozMp3) {
		inputs.push('-i', pz.vozMp3, '-i', pz.cierreMp3);
		filtros.push(`[2:a]adelay=${pz.iniVoz * 1000}|${pz.iniVoz * 1000}[voz]`,
			`[3:a]adelay=${Math.round(pz.iniCierre * 1000)}|${Math.round(pz.iniCierre * 1000)}[cie]`,
			'[mus][voz][cie]amix=inputs=3:duration=first:dropout_transition=2[a]');
	} else {
		filtros.push('[mus]anull[a]');
	}
	execFileSync(FFMPEG, ['-y', '-v', 'error', '-ss', '1.0', ...inputs,
		'-filter_complex', filtros.join(';'),
		'-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
		'-c:a', 'aac', '-b:a', '128k', '-t', String(pz.dur), '-movflags', '+faststart', dest], { stdio: 'pipe' });
	unlinkSync(src);
	console.log(`${pz.nombre}.mp4 ok (${duracion(dest).toFixed(1)}s)`);
}
await browser.close();
srv.close();
