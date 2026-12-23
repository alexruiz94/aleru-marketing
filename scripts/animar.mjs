// animar.mjs — convierte flyers estáticos en video 9:16 con Ken Burns.
// El flyer (4:5) va centrado sobre una copia difusa de sí mismo que
// rellena el 1080x1920 — nada del diseño se recorta. Zoom in/out
// alternado por pieza + una pista de social/audio rotada.
// Requiere: ffmpeg en scripts/tools/ffmpeg.
// Uso: node animar.mjs [--solo cuaderno-fiados] [--seg 7] [--audio motivating-mornings]
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { FFMPEG } from './lib-social.mjs';

const SOCIAL = './social';
const OUT = `${SOCIAL}/animados`;
const TEMP = `${SOCIAL}/temp`;
mkdirSync(OUT, { recursive: true });
mkdirSync(TEMP, { recursive: true });

const args = process.argv.slice(2);
const solo = args.includes('--solo') ? args[args.indexOf('--solo') + 1] : null;
const seg = args.includes('--seg') ? Number(args[args.indexOf('--seg') + 1]) : 7;
const audioArg = args.includes('--audio') ? args[args.indexOf('--audio') + 1] : null;

const pistas = readdirSync(`${SOCIAL}/audio`).filter((f) => f.endsWith('.mp3'));
const flyers = readdirSync(`${SOCIAL}/flyers`)
	.filter((f) => f.startsWith('flyer-') && f.endsWith('.png'))
	.map((f) => f.replace(/^flyer-/, '').replace(/\.png$/, ''));

const lista = solo ? [solo] : flyers;
let hechos = 0;

for (const [i, slug] of lista.entries()) {
	const src = `${SOCIAL}/flyers/flyer-${slug}.png`;
	const dest = `${OUT}/${slug}-anim.mp4`;
	const comp = `${TEMP}/${slug}-comp.png`;
	if (!existsSync(src)) { console.log(`· ${slug} — no existe ${src}`); continue; }

	// paso 1: composite 1080x1920 — fondo = el mismo flyer escalado a
	// cubrir + blur fuerte; flyer completo centrado encima
	try {
		execFileSync(FFMPEG, ['-y', '-i', src, '-filter_complex',
			'[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=40,eq=brightness=-0.05:saturation=0.9[bg];' +
			'[0:v]scale=1010:-1[fg];' +
			'[bg][fg]overlay=(W-w)/2:(H-h)/2',
			'-frames:v', '1', comp], { stdio: 'pipe' });
	} catch (e) { console.error(`✗ ${slug}: composite falló — ${String(e).slice(0, 200)}`); continue; }

	// paso 2: Ken Burns — zoom in en pares, out en impares
	const zIn = "min(zoom+0.0009,1.15)";
	const zOut = "if(eq(on,1),1.15,max(zoom-0.0009,1.0))";
	const z = i % 2 === 0 ? zIn : zOut;
	const audio = `${SOCIAL}/audio/${audioArg ? `${audioArg}.mp3` : pistas[i % pistas.length]}`;
	const filtros = `zoompan=z='${z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${seg * 25}:s=1080x1920:fps=25,format=yuv420p`;

	try {
		execFileSync(FFMPEG, ['-y', '-loop', '1', '-i', comp, '-i', audio,
			'-vf', filtros, '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
			'-c:a', 'aac', '-b:a', '128k', '-t', String(seg), '-shortest', dest],
			{ stdio: 'pipe' });
		console.log(`✓ ${slug} [${z === zIn ? 'in' : 'out'} · ${audio.split('/').pop().replace('.mp3', '')}] → ${dest}`);
		hechos++;
	} catch (e) {
		console.error(`✗ ${slug}: ffmpeg falló — ${String(e.stderr ?? e).slice(0, 300)}`);
	}
}
console.log(`\n${hechos} flyers animados → social/animados/*-anim.mp4`);
