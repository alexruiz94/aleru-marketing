// voz.mjs — narración es-VE sobre reels existentes (edge-tts, gratis).
// Toma social/reels/<slug>-reel.mp4, genera voz neural venezolana con
// edge-tts, la mezcla sobre la música (al 15%) y quema subtítulos —
// el reel pasa de "slides con música" a mini-anuncio narrado.
// Requiere: pip install edge-tts · ffmpeg en scripts/tools/ffmpeg.
// Uso: node voz.mjs [--solo fiados] [--voz es-VE-PaolaNeural] [--sin-subs]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { FFMPEG, duracion } from './lib-social.mjs';
import { copyUniversal, COPYS } from './copys.mjs';

const OUT = './social';
const TEMP = `${OUT}/temp`;
mkdirSync(TEMP, { recursive: true });

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;
const vozArg = args.includes('--voz') ? args[args.indexOf('--voz') + 1] : null;
const sinSubs = args.includes('--sin-subs');
const rate = args.includes('--rate') ? args[args.indexOf('--rate') + 1] : '-8%';

// locutores — se alternan por pieza para variar la voz del canal
const VOCES = ['es-VE-SebastianNeural', 'es-VE-PaolaNeural'];

// ---------- guiones ----------
// Narración por pieza: si hay GUION usa ese; si no, toma la 1ª línea del
// copy (el gancho) + la 1ª línea del cuerpo — suficiente para reels cortos.
const GUIONES = {
	// overrides puntuales cuando el copy no se presta a leerse en voz alta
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
	return frases.length ? frases.join(' ') : null;
};

const srtTime = (ms) => {
	const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
	const m = String(Math.floor(ms / 60000) % 60).padStart(2, '0');
	const s = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
	return `${h}:${m}:${s},${String(Math.round(ms % 1000)).padStart(3, '0')}`;
};

const reels = existsSync(`${OUT}/reels`)
	? (await import('node:fs')).readdirSync(`${OUT}/reels`)
		.filter((f) => f.endsWith('-reel.mp4') && !f.includes('-voz'))
		.map((f) => f.replace('-reel.mp4', ''))
	: [];

const lista = solo ? [solo] : reels;
let hechos = 0;

for (const [i, slug] of lista.entries()) {
	const voz = vozArg || VOCES[i % VOCES.length];
	const src = `${OUT}/reels/${slug}-reel.mp4`;
	const dest = `${OUT}/reels/${slug}-voz.mp4`;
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
	// antes del fin del reel — con pausa natural entre ambos
	const durV = duracion(src);
	const dCuerpo = duracion(vozMp3);
	const dCierre = duracion(cierreMp3);
	const iniCuerpo = 500;
	const iniCierre = Math.max(iniCuerpo + dCuerpo * 1000 + 600, Math.round((durV - dCierre) * 1000) - 400);

	// srt unido: cues del cuerpo + cue del cierre en su posición real
	if (existsSync(vozSrt)) {
		const cues = readFileSync(vozSrt, 'utf8').trim().split(/\n\s*\n/).filter(Boolean);
		const finCierre = iniCierre + dCierre * 1000;
		cues.push(`${cues.length + 1}\n${srtTime(iniCierre)} --> ${srtTime(finCierre)}\n${CIERRE}`);
		const { writeFileSync } = await import('node:fs');
		writeFileSync(vozSrt, cues.join('\n\n') + '\n');
	}

	// mezcla: música original al 15% + cuerpo + cierre al final
	const filtros = ['[0:a]volume=0.15[mus]', `[1:a]adelay=${iniCuerpo}|${iniCuerpo}[cuerpo]`, `[2:a]adelay=${iniCierre}|${iniCierre}[cierre]`];
	filtros.push('[mus][cuerpo][cierre]amix=inputs=3:duration=first:dropout_transition=2[a]');

	const cmd = ['-y', '-i', src, '-i', vozMp3, '-i', cierreMp3, '-filter_complex', filtros.join(';')];
	if (!sinSubs && existsSync(vozSrt)) {
		// subtítulos quemados — blancos, abajo-centro, con fondo semitransparente
		cmd.push('-vf', `subtitles='${vozSrt.replace(/\\/g, '/')}':force_style='FontSize=6.5,PrimaryColour=&HFFFFFF,BorderStyle=4,BackColour=&H96000000,Outline=0,Shadow=0,MarginV=38,Alignment=2'`);
		cmd.push('-c:v', 'libx264', '-preset', 'fast', '-crf', '20');
	} else {
		cmd.push('-c:v', 'copy');
	}
	cmd.push('-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k', '-shortest', dest);
	try {
		execFileSync(FFMPEG, cmd, { stdio: 'pipe' });
		console.log(`✓ ${slug} [${voz.includes('Paola') ? 'Paola' : 'Sebastián'}] → ${dest} (${duracion(dest).toFixed(1)}s) — "${guion.slice(0, 60)}…"`);
		hechos++;
	} catch (e) {
		console.error(`✗ ${slug}: ffmpeg falló — ${String(e.stderr ?? e).slice(0, 300)}`);
	}
}
console.log(`\n${hechos} reels narrados → social/reels/*-voz.mp4`);
