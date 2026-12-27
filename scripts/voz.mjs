// voz.mjs — narración es-VE sobre reels (edge-tts, gratis).
// Toma social/fuentes/<slug>-reel.mp4 (fuente muda de reels-ads.mjs) y
// genera <slug>-voz.mp4 — el ÚNICO formato publicable: el fuente se
// elimina tras narrar, ya no existen reels sin voz en el inventario.
// Requiere: pip install edge-tts · ffmpeg en scripts/tools/ffmpeg.
// Uso: node voz.mjs [--solo fiados] [--voz es-VE-SebastianNeural] [--sin-subs]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, unlinkSync } from 'node:fs';
import { FFMPEG, duracion } from './lib-social.mjs';
import { copyUniversal, COPYS } from './copys.mjs';

const OUT = './social';
const TEMP = `${OUT}/temp`;
mkdirSync(TEMP, { recursive: true });

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;
const vozArg = args.includes('--voz') ? args[args.indexOf('--voz') + 1] : null;
const sinSubs = args.includes('--sin-subs');
// --sin-cierre: para el formato wrapper del avatar — el cierre "aleru,
// tu negocio en orden" lo pone social/avatar/cierre-full.mp4 al montar
const sinCierre = args.includes('--sin-cierre');
const rate = args.includes('--rate') ? args[args.indexOf('--rate') + 1] : '-8%';

// locutor por defecto: Sebastián — la misma voz del avatar (intro/cierre);
// Paola queda disponible vía --voz para piezas puntuales
const VOZ_DEF = 'es-VE-SebastianNeural';

// el locutor lee literal lo que ve — normalizar siglas y símbolos al
// español hablado antes de mandar el texto a edge-tts
const normalizarParaVoz = (t) => t
	.replace(/\bBCV\b/g, 'Banco Central de Venezuela')
	.replace(/\bBs\.?\b/g, 'bolívares')
	.replace(/\$(\d+)/g, '$1 dólares')
	.replace(/€(\d+)/g, '$1 euros')
	.replace(/\$/g, ' dólares ')
	.replace(/€/g, ' euros ')
	.replace(/\bUSD\b/g, 'dólares')
	.replace(/\/mes\b/g, ' al mes')
	.replace(/\b(\d+)s\b/g, '$1 segundos')
	.replace(/\b(\d+)mm\b/g, '$1 milímetros')
	.replace(/\(\s+/g, '(')
	.replace(/\s+\)/g, ')')
	.replace(/\s+([,.;:!?])/g, '$1')
	.replace(/\s{2,}/g, ' ')
	.trim();

// ---------- guiones ----------
// Narración por pieza: si hay GUION usa ese; si no, toma la 1ª línea del
// copy (el gancho) + la 1ª línea del cuerpo — suficiente para reels cortos.
const GUIONES = {
	// overrides puntuales cuando el copy no se presta a leerse en voz alta
	'saldo': 'Paga tu sistema como recargas tu teléfono. Recarga el saldo que quieras — pago móvil o débito inmediato. Se descuenta día a día, sin mensualidad amarrada.',
	'prueba-gratis': 'Entra con Google, pon el nombre de tu negocio y listo — dos clics. Tienes siete días gratis para verlo funcionar en tu negocio. Sin tarjeta, sin compromiso.'
};

// cierre de marca — audio aparte, se coloca al FINAL del reel
const CIERRE = 'aleru, tu negocio en orden.';

// devuelve { cuerpo } — el cierre es siempre CIERRE (va en audio propio)
const guionDe = (slug) => {
	if (GUIONES[slug]) return GUIONES[slug];
	if (!COPYS[slug]) return null;
	const lineas = copyUniversal(slug).split('\n').map((l) => l.trim()).filter(Boolean);
	// gancho + primer cuerpo, sin CTAs ni hashtags — cada línea es una
	// frase: si no cierra con puntuación terminal se le pone punto para
	// que el locutor haga la pausa (sin esto se lee todo corrido)
	const frases = lineas
		.filter((l) => !/^link en la bio|^[#💾📤💚]|comenta/i.test(l))
		.slice(0, 3)
		.map((l) => l
			.replace(/[#][\wáéíóúñ]+/gi, '')
			.replace(/[^\p{L}\p{N}\p{P}\p{Sc}\p{Zs}]/gu, '')
			.replace(/\s+([,.;:])/g, '$1')
			.replace(/\s+/g, ' ')
			.trim())
		.filter(Boolean)
		.map((l) => (/[.!?…:]$/.test(l) ? l : `${l}.`));
	return frases.length ? normalizarParaVoz(frases.join(' ')) : null;
};

const srtTime = (ms) => {
	const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
	const m = String(Math.floor(ms / 60000) % 60).padStart(2, '0');
	const s = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
	return `${h}:${m}:${s},${String(Math.round(ms % 1000)).padStart(3, '0')}`;
};

const reels = existsSync(`${OUT}/fuentes`)
	? (await import('node:fs')).readdirSync(`${OUT}/fuentes`)
		.filter((f) => f.endsWith('-reel.mp4') && !f.includes('-voz'))
		.map((f) => f.replace('-reel.mp4', ''))
	: [];

const lista = solo ? [solo] : reels;
let hechos = 0;

for (const slug of lista) {
	const voz = vozArg || VOZ_DEF;
	const src = `${OUT}/fuentes/${slug}-reel.mp4`;
	const dest = `${OUT}/fuentes/${slug}-voz.mp4`;
	if (!existsSync(src)) { console.log(`· ${slug} — no existe ${src}`); continue; }
	const guion = guionDe(slug);
	if (!guion) { console.log(`· ${slug} — sin guion/copy, salto`); continue; }

	const vozMp3 = `${TEMP}/${slug}-voz.mp3`;
	const vozSrt = `${TEMP}/${slug}-voz.srt`;
	const cierreMp3 = `${TEMP}/${slug}-cierre.mp3`;
	try {
		execFileSync('edge-tts', ['--voice', voz, '--rate', rate, '--text', guion,
			'--write-media', vozMp3, '--write-subtitles', vozSrt], { stdio: 'pipe' });
		execFileSync('edge-tts', ['--voice', voz, '--rate', rate, '--text', CIERRE,
			'--write-media', cierreMp3], { stdio: 'pipe' });
	} catch (e) { console.error(`✗ ${slug}: edge-tts falló — ${String(e).slice(0, 120)}`); continue; }

	// cuerpo arranca a los 0.5s; el cierre se coloca para terminar ~0.4s
	// antes del fin del reel — con pausa natural entre ambos. Si el reel
	// es corto y el cierre no cabe, se extiende el último frame (tpad)
	const durV = duracion(src);
	const dCuerpo = duracion(vozMp3);
	const dCierre = sinCierre ? 0 : duracion(cierreMp3);
	const iniCuerpo = 500;
	const iniCierre = Math.max(iniCuerpo + dCuerpo * 1000 + 600, Math.round((durV - dCierre) * 1000) - 400);
	const padSeg = sinCierre ? 0 : Math.max(0, (iniCierre + dCierre * 1000 + 300) / 1000 - durV);

	// srt unido: cues del cuerpo + cue del cierre en su posición real
	if (!sinCierre && existsSync(vozSrt)) {
		const cues = readFileSync(vozSrt, 'utf8').trim().split(/\n\s*\n/).filter(Boolean);
		const finCierre = iniCierre + dCierre * 1000;
		cues.push(`${cues.length + 1}\n${srtTime(iniCierre)} --> ${srtTime(finCierre)}\n${CIERRE}`);
		const { writeFileSync } = await import('node:fs');
		writeFileSync(vozSrt, cues.join('\n\n') + '\n');
	}

	// mezcla: música al 15% (rellenada si el video se extiende) + cuerpo
	// + cierre al final. El video se estira congelando el último frame
	// cuando el cierre no cabe en la duración original
	const totalSeg = durV + padSeg;
	const vf = [];
	if (padSeg > 0) vf.push(`tpad=stop_mode=clone:stop_duration=${padSeg.toFixed(2)}`);
	if (!sinSubs && existsSync(vozSrt)) {
		vf.push(`subtitles='${vozSrt.replace(/\\/g, '/')}':force_style='FontSize=6.5,PrimaryColour=&HFFFFFF,BorderStyle=4,BackColour=&H96000000,Outline=0,Shadow=0,MarginV=38,Alignment=2'`);
	}
	const filtros = [`[0:a]apad=whole_dur=${totalSeg.toFixed(2)},volume=0.15[mus]`,
		`[1:a]adelay=${iniCuerpo}|${iniCuerpo}[cuerpo]`];
	if (sinCierre) {
		filtros.push('[mus][cuerpo]amix=inputs=2:duration=first:dropout_transition=2[a]');
	} else {
		filtros.push(`[2:a]adelay=${iniCierre}|${iniCierre}[cierre]`,
			'[mus][cuerpo][cierre]amix=inputs=3:duration=first:dropout_transition=2[a]');
	}

	const cmd = ['-y', '-i', src, '-i', vozMp3, '-i', cierreMp3, '-filter_complex', filtros.join(';')];
	if (vf.length) {
		cmd.push('-vf', vf.join(','), '-c:v', 'libx264', '-preset', 'fast', '-crf', '20');
	} else {
		cmd.push('-c:v', 'copy');
	}
	cmd.push('-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k', '-t', totalSeg.toFixed(2), dest);
	try {
		execFileSync(FFMPEG, cmd, { stdio: 'pipe' });
		unlinkSync(src); // el fuente mudo ya no es publicable — se elimina
		console.log(`✓ ${slug} [${voz.includes('Paola') ? 'Paola' : 'Sebastián'}] → ${dest} (${duracion(dest).toFixed(1)}s) — "${guion.slice(0, 60)}…"`);
		hechos++;
	} catch (e) {
		console.error(`✗ ${slug}: ffmpeg falló — ${String(e.stderr ?? e).slice(0, 300)}`);
	}
}
console.log(`\n${hechos} reels narrados → social/fuentes/*-voz.mp4`);
