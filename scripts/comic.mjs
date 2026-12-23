// comic.mjs — episodio dramatizado del cómic "Mateo y Valeria".
// Lee social/comics/<ep>/guion.json + las páginas PNG y genera
// <ep>-capitulo.mp4 (1080×1920): cada página con zoom suave mientras
// suena su diálogo — Paola=Valeria/narradora, Sebastián=Mateo.
// Requiere: pip install edge-tts · ffmpeg en scripts/tools/ffmpeg.
//
// Uso: node comic.mjs ep01-fiados [--sin-subs] [--rate -8%]
//
// social/comics/<ep>/guion.json:
// {
//   "titulo": "El cuaderno de fiados",
//   "lineas": [
//     { "pagina": "01.png", "voz": "narrador", "texto": "..." },
//     { "pagina": "02.png", "voz": "mateo",    "texto": "..." },
//     { "pagina": "02.png", "voz": "valeria",  "texto": "...",
//       "rect": [0.52, 0.05, 0.46, 0.55] }
//   ]
// }
// Varias líneas pueden compartir página. `rect` = [x, y, w, h]
// normalizado (0-1): la viñeta donde ocurre esa línea → el video
// encuadra y zoomea esa región (motion comic), no la página entera.
// Sin rect: página completa con zoom lento.
// Voces: narrador=Paola · valeria=Paola · mateo=
// Sebastián · carmen=Paola (pitch distinto para diferenciarla).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync, readdirSync } from 'node:fs';
import { FFMPEG, duracion } from './lib-social.mjs';
import { resolve } from 'node:path';

const EP = process.argv[2];
if (!EP || EP.startsWith('--')) {
	console.log('uso: node comic.mjs <episodio>  — ej: node comic.mjs ep01-fiados');
	process.exit(1);
}
const args = process.argv.slice(3);
const sinSubs = args.includes('--sin-subs');
const rate = args.includes('--rate') ? args[args.indexOf('--rate') + 1] : '-8%';

const DIR = `./social/comics/${EP}`;
const TEMP = './social/temp';
const CIERRE = 'aleru, tu negocio en orden.';
const W = 1080, H = 1920, FPS = 30, PAUSA = 0.35; // seg entre líneas

// locutor por personaje — voz + pitch para diferenciar
const VOCES = {
	narrador: { voz: 'es-VE-PaolaNeural', pitch: '+0Hz' },
	valeria: { voz: 'es-VE-PaolaNeural', pitch: '+0Hz' },
	mateo: { voz: 'es-VE-SebastianNeural', pitch: '+0Hz' },
	carmen: { voz: 'es-VE-PaolaNeural', pitch: '-8Hz' },
};
const ETIQUETA = { narrador: '', valeria: 'Valeria: ', mateo: 'Mateo: ', carmen: 'Doña Carmen: ' };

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
	.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
	.replace(/\s+([,.;:!?])/g, '$1')
	.replace(/\s{2,}/g, ' ').trim();

const srtTime = (seg) => {
	const h = String(Math.floor(seg / 3600)).padStart(2, '0');
	const m = String(Math.floor(seg / 60) % 60).padStart(2, '0');
	const s = String(Math.floor(seg % 60)).padStart(2, '0');
	return `${h}:${m}:${s},${String(Math.round((seg % 1) * 1000)).padStart(3, '0')}`;
};

const guion = JSON.parse(readFileSync(`${DIR}/guion.json`, 'utf8'));
mkdirSync(`${TEMP}/comic`, { recursive: true });

// 1) compone cada plano: si la línea trae `rect` se recorta la viñeta
// y se compone ella (viñeta nítida sobre su propio fondo difuso);
// sin rect se compone la página completa — ambos casos a 1080×1920
const comp = new Map();
const clavePlano = (l) => `${l.pagina}|${(l.rect ?? []).join(',')}`;
for (const l of guion.lineas) {
	const clave = clavePlano(l);
	if (comp.has(clave)) continue;
	const src = `${DIR}/${l.pagina}`;
	if (!existsSync(src)) { console.error(`falta ${src}`); process.exit(1); }
	const out = `${TEMP}/comic/${EP}-${clave.replace(/\W+/g, '')}-comp.png`;
	const crop = l.rect
		? `crop=w='iw*${l.rect[2]}':h='ih*${l.rect[3]}':x='iw*${l.rect[0]}':y='ih*${l.rect[1]}',`
		: '';
	execFileSync(FFMPEG, ['-y', '-i', src, '-filter_complex',
		`[0:v]${crop}split[base1][base2];` +
		`[base1]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},gblur=sigma=28[bg];` +
		`[base2]scale=${W}:-2:force_original_aspect_ratio=decrease[fg];` +
		`[bg][fg]overlay=(W-w)/2:(H-h)/2[out]`, '-map', '[out]', '-frames:v', '1', out], { stdio: 'pipe' });
	comp.set(clave, out);
}

// 2) TTS por línea — duración dicta cuánto dura el plano
let t = 0.4; // colchón de arranque
const pistas = [], cues = [];
for (const [i, l] of guion.lineas.entries()) {
	const v = VOCES[l.voz] ?? VOCES.narrador;
	const mp3 = `${TEMP}/comic/${EP}-linea-${String(i).padStart(2, '0')}.mp3`;
	const cmd = ['--voice', v.voz, '--rate', rate, '--text', normalizarParaVoz(l.texto),
		'--write-media', mp3];
	if (v.pitch !== '+0Hz') cmd.push('--pitch', v.pitch);
	execFileSync('edge-tts', cmd, { stdio: 'pipe' });
	const d = duracion(mp3);
	pistas.push({ mp3, ini: t, dur: d, plano: clavePlano(l) });
	cues.push({ ini: t, fin: t + d, texto: `${ETIQUETA[l.voz] ?? ''}${l.texto}` });
	t += d + PAUSA;
}

// cierre de marca sobre la última página
const cierreMp3 = `${TEMP}/comic/${EP}-cierre.mp3`;
execFileSync('edge-tts', ['--voice', 'es-VE-PaolaNeural', '--rate', rate,
	'--text', CIERRE, '--write-media', cierreMp3], { stdio: 'pipe' });
const dCierre = duracion(cierreMp3);
const iniCierre = t + 0.4;
cues.push({ ini: iniCierre, fin: iniCierre + dCierre, texto: 'aleru, tu negocio en orden.' });
const totalSeg = iniCierre + dCierre + 1.0;

// 3) segmentos de video — un plano por línea, zoom alternado
const segs = [];
let cursor = 0;
for (const [i, p] of pistas.entries()) {
	const segDur = (pistas[i + 1]?.ini ?? totalSeg) - cursor;
	const seg = `${TEMP}/comic/${EP}-seg-${String(i).padStart(2, '0')}.mp4`;
	const frames = Math.ceil(segDur * FPS);
	execFileSync(FFMPEG, ['-y', '-loop', '1', '-i', comp.get(p.plano), '-vf',
		`zoompan=z='min(${i % 2 === 0 ? 'zoom+0.0007' : `1.18-(on/${frames})*0.18`},1.18)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${W}x${H}:fps=${FPS}`,
		'-t', segDur.toFixed(3), '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
		'-pix_fmt', 'yuv420p', '-an', seg], { stdio: 'pipe' });
	segs.push(seg);
	cursor += segDur;
}
const lista = `${TEMP}/comic/${EP}-lista.txt`;
writeFileSync(lista, segs.map((s) => `file '${resolve(s).replace(/\\/g, '/')}'`).join('\n'));

// 4) mezcla: video concatenado + cada línea en su tiempo + música + cierre
const musica = readdirSync('./social/audio').filter((f) => f.endsWith('.mp3'))[0];
const inputs = ['-f', 'concat', '-safe', '0', '-i', lista];
if (musica) inputs.push('-stream_loop', '-1', '-i', `./social/audio/${musica}`);
for (const p of pistas) inputs.push('-i', p.mp3);
inputs.push('-i', cierreMp3);
const base = musica ? 2 : 1;
const filtros = [];
if (musica) filtros.push(`[1:a]volume=0.10[mus]`);
pistas.forEach((p, i) => filtros.push(`[${base + i}:a]adelay=${Math.round(p.ini * 1000)}|${Math.round(p.ini * 1000)}[l${i}]`));
filtros.push(`[${base + pistas.length}:a]adelay=${Math.round(iniCierre * 1000)}|${Math.round(iniCierre * 1000)}[cie]`);
filtros.push(`${musica ? '[mus]' : ''}${pistas.map((_, i) => `[l${i}]`).join('')}[cie]amix=inputs=${pistas.length + (musica ? 2 : 1)}:duration=first:dropout_transition=2[a]`);

// 5) subtítulos con nombre de personaje
let vf = '';
if (!sinSubs) {
	const srt = cues.map((c, i) => `${i + 1}\n${srtTime(c.ini)} --> ${srtTime(c.fin)}\n${c.texto}`).join('\n\n');
	const srtPath = `${TEMP}/comic/${EP}-subs.srt`;
	writeFileSync(srtPath, srt + '\n', 'utf8');
	vf = `subtitles='${srtPath.replace(/\\/g, '/')}':force_style='FontSize=6.5,PrimaryColour=&HFFFFFF,BorderStyle=4,BackColour=&H96000000,Outline=0,Shadow=0,MarginV=38,Alignment=2'`;
}

const dest = `${DIR}/${EP}-capitulo.mp4`;
const cmd = [...inputs, '-filter_complex', filtros.join(';'), '-map', '0:v', '-map', '[a]'];
if (vf) cmd.push('-vf', vf);
cmd.push('-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-c:a', 'aac', '-b:a', '128k',
	'-t', totalSeg.toFixed(2), dest);
try {
	execFileSync(FFMPEG, cmd, { stdio: 'pipe' });
	console.log(`✓ ${EP} → ${dest} (${totalSeg.toFixed(1)}s, ${guion.lineas.length} líneas)`);
	console.log(`  voces: ${[...new Set(guion.lineas.map((l) => l.voz))].join(', ')}`);
} catch (e) {
	console.error(`✗ ffmpeg falló — ${String(e.stderr ?? e).slice(0, 500)}`);
}
