// avatar-wrap.mjs — envuelve un reel narrado con el intro y cierre del avatar.
// Entrada: social/reels/<slug>-voz.mp4 → salida: <slug>-avatar.mp4
// Detecta la cola congelada del reel con freezedetect y la recorta.
// Uso: node avatar-wrap.mjs <slug|todos> [--margen 0.3]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { FFMPEG, duracion } from './lib-social.mjs';

const OUT = './social';
const AV = `${OUT}/avatar`;
const INTRO = `${AV}/intro-full.mp4`;
const CIERRE = `${AV}/cierre-full.mp4`;
const FADE = 0.4;

const args = process.argv.slice(2);
const margen = args.includes('--margen') ? parseFloat(args[args.indexOf('--margen') + 1]) : 0;
const objetivo = args.find((a) => !a.startsWith('--') && isNaN(Number(a)));
const SLUGS = objetivo && objetivo !== 'todos' ? objetivo.split(',') : null;

// último freeze que llega al final del clip = cola vacía → punto de corte.
// OJO: la narración puede seguir hablando sobre el frame congelado — el
// corte es max(freeze_visual, fin_del_audio) para no truncar la voz.
const finContenido = (src) => {
	const rv = spawnSync(FFMPEG, ['-i', src,
		'-vf', 'freezedetect=n=0.001:d=0.5', '-an', '-f', 'null', '-'],
		{ encoding: 'utf8' });
	const outV = rv.stderr || ''; // ffmpeg loguea a stderr
	const d = duracion(src);
	// la cola vacía = freeze que empieza y nunca termina (llega al EOF)
	const starts = [...outV.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => parseFloat(m[1]));
	const ends = [...outV.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => parseFloat(m[1]));
	const cola = starts.length > ends.length ? starts[starts.length - 1] : d;
	// fin real del audio = inicio del último silencio que llega al EOF
	const ra = spawnSync(FFMPEG, ['-i', src,
		'-af', 'silencedetect=n=-35dB:d=0.4', '-vn', '-f', 'null', '-'],
		{ encoding: 'utf8' });
	const outA = ra.stderr || '';
	const sStarts = [...outA.matchAll(/silence_start: ([\d.]+)/g)].map((m) => parseFloat(m[1]));
	const sEnds = [...outA.matchAll(/silence_end: ([\d.]+)/g)].map((m) => parseFloat(m[1]));
	// un silencio "llega al EOF" si no tiene end o si su end = fin del clip
	const finAudio = sStarts.length && (sEnds.length < sStarts.length || sEnds[sEnds.length - 1] >= d - 0.05)
		? sStarts[sStarts.length - 1] : d;
	// el padding del reel es pantalla EN BLANCO (no frame congelado):
	// el video se corta en `cola` y el último frame se clona con tpad
	// hasta `finAudio` — la voz termina sobre el último frame, nunca en blanco
	return { corte: Math.min(cola, d), fin: Math.min(Math.max(cola, finAudio) + margen, d) };
};

const PORTADA_F = 0.3; // fade portada → intro

const wrap = (slug) => {
	const src = `${OUT}/reels/${slug}-voz.mp4`;
	const dest = `${OUT}/reels/${slug}-avatar.mp4`;
	const portadaMp4 = `${OUT}/portadas/${slug}.mp4`;
	const portadaPng = `${OUT}/portadas/${slug}.png`;
	if (!existsSync(src)) { console.log(`· ${slug} — falta ${src}`); return false; }
	const dIntro = duracion(INTRO), dCierre = duracion(CIERRE);
	const { corte, fin: dCont } = finContenido(src);
	// portada: video animado si existe, si no el PNG como still 1.2s
	const esVideo = existsSync(portadaMp4);
	const hayPortada = esVideo || existsSync(portadaPng);
	const dPortada = esVideo ? duracion(portadaMp4) : 1.2;
	// [portada ⋈ intro] queda como cabeza — los offsets se recorren
	const cabeza = hayPortada ? dPortada - PORTADA_F : 0;
	const off1 = cabeza + dIntro - FADE;              // fade → contenido
	const off2 = off1 + dCont - FADE;                 // fade contenido→cierre
	const total = off2 + dCierre;
	const pre = hayPortada
		? `[3:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,settb=AVTB,fps=30,trim=duration=${dPortada},setpts=PTS-STARTPTS[cv];` +
		  `[4:a]atrim=duration=${dPortada},asetpts=PTS-STARTPTS[ca];` +
		  `[cv][v0]xfade=transition=fade:duration=${PORTADA_F}:offset=${(dPortada - PORTADA_F).toFixed(3)}[vx0];` +
		  `[ca][0:a]acrossfade=d=${PORTADA_F}[ax0];`
		: '';
	const cabezaV = hayPortada ? 'vx0' : 'v0', cabezaA = hayPortada ? 'ax0' : '0:a';
	const insumos = ['-i', INTRO, '-i', src, '-i', CIERRE];
	if (hayPortada) {
		if (esVideo) insumos.push('-i', portadaMp4);
		else insumos.push('-loop', '1', '-t', String(dPortada), '-i', portadaPng);
		insumos.push('-f', 'lavfi', '-t', String(dPortada), '-i', 'anullsrc=r=48000:cl=stereo');
	}
	execFileSync(FFMPEG, ['-y', '-v', 'error',
		...insumos, '-filter_complex',
		`[0:v]settb=AVTB,fps=30[v0];[1:v]settb=AVTB,fps=30,trim=duration=${corte.toFixed(3)},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=${(dCont - corte).toFixed(3)}[v1];[2:v]settb=AVTB,fps=30[v2];` +
		`[1:a]atrim=duration=${dCont.toFixed(3)},asetpts=PTS-STARTPTS[a1];` + pre +
		`[${cabezaV}][v1]xfade=transition=fade:duration=${FADE}:offset=${off1.toFixed(3)}[vx1];` +
		`[${cabezaA}][a1]acrossfade=d=${FADE}[ax1];` +
		`[vx1][v2]xfade=transition=fade:duration=${FADE}:offset=${off2.toFixed(3)}[v];` +
		`[ax1][2:a]acrossfade=d=${FADE}[a]`,
		'-map', '[v]', '-map', '[a]',
		'-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
		'-t', total.toFixed(3), dest], { stdio: 'pipe' });
	console.log(`✓ ${slug} → ${dest} (${duracion(dest).toFixed(1)}s · contenido ${dCont.toFixed(1)}s)`);
	return true;
};

let lista;
if (!SLUGS) {
	lista = readdirSync(`${OUT}/reels`).filter((f) => f.endsWith('-voz.mp4'))
		.map((f) => f.replace('-voz.mp4', ''));
} else lista = SLUGS;

let hechos = 0;
for (const slug of lista) if (wrap(slug)) hechos++;
console.log(`\n${hechos}/${lista.length} reels envueltos → social/reels/*-avatar.mp4`);
