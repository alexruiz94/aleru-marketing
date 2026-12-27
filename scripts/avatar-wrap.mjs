// avatar-wrap.mjs — envuelve un reel narrado con el intro y cierre del avatar.
// Entrada: social/fuentes/<slug>-voz.mp4 → salida: social/tiktok-meta/<slug-sin-ads->.mp4
// Detecta la cola congelada del reel con freezedetect y la recorta.
// Uso: node avatar-wrap.mjs <slug|todos> [--margen 0.3]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { FFMPEG, duracion } from './lib-social.mjs';

const OUT = './social';
const AV = `${OUT}/tiktok-meta/avatar`;
const TK = `${OUT}/tiktok-meta`;
const FADE = 0.4;

// ---------- contextos: mismo avatar, distinto escenario ----------
// intro: intro-full (estudio+zoom+TPV) o intro-<ctx>-full (hablado+toma+boot)
// — todos dicen la misma línea genérica ("¿tu negocio todavía enfrenta
//   este problema?"), referencia a la portada: sirven para cualquier reel
// cierre: cierre-full (pantalla de cine) o cierre-<ctx>-full (escena+end-card)
const INTROS = {
	estudio: `${AV}/intro-full.mp4`,
	mostrador: `${AV}/intro-mostrador-full.mp4`,
	cocina: `${AV}/intro-cocina-full.mp4`,
	vitrina: `${AV}/intro-vitrina-full.mp4`
};
const CIERRES = {
	pantalla: `${AV}/cierre-full.mp4`,
	tienda: `${AV}/cierre-tienda-full.mp4`,
	camara: `${AV}/cierre-camara-full.mp4`,
	cocina: `${AV}/cierre-cocinacierre-full.mp4`
};

// cierre que corresponde al intro (misma "zona" del negocio):
//   vitrina (afuera de la tienda) → tienda (baja la santamaría)
//   mostrador (pasillo del local) → camara (camina a cámara)
//   cocina (estación)             → cocina (mismo escenario, gesto de cierre)
//   estudio                       → pantalla (enciende la de cine)
const CIERRE_POR_INTRO = {
	estudio: 'pantalla',
	mostrador: 'camara',
	cocina: 'cocina',
	vitrina: 'tienda'
};

// slug → contexto del intro — lo que no esté mapeado usa estudio
const MAPA = {
	'fiados': 'mostrador',
	'cedula': 'mostrador',
	'ticket': 'mostrador',
	'gancho': 'mostrador',
	'tasa': 'mostrador',
	'igtf': 'mostrador',
	'precio-abierto': 'mostrador',
	'precios-mente': 'mostrador',
	'velocidad': 'mostrador',
	'whatsapp': 'mostrador',
	'fiscal': 'mostrador',
	'offline': 'mostrador',
	'compras': 'mostrador',
	'restaurante': 'cocina',
	'undia': 'vitrina',
	'vuelta': 'vitrina',
	'cuesta-enero': 'vitrina',
	'dueno': 'vitrina',
	'mito': 'vitrina',
	'senales': 'vitrina',
	'vencimiento': 'vitrina',
	'propositos-negocio': 'vitrina',
	'inventario-enero': 'vitrina'
	// planes, demo, saldo, prueba-gratis → default (estudio)
};
const piezas = (slug) => {
	const i = MAPA[slug] ?? 'estudio';
	return {
		intro: INTROS[i],
		cierre: CIERRES[CIERRE_POR_INTRO[i]]
	};
};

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
	const src = `${OUT}/fuentes/${slug}-voz.mp4`;
	const nombre = slug.replace(/^ads-/, '');
	const dest = `${TK}/${nombre}.mp4`;
	const portadaMp4 = `${TK}/portadas/${nombre}.mp4`;
	const portadaPng = `${TK}/portadas/${nombre}.png`;
	if (!existsSync(src)) { console.log(`· ${slug} — falta ${src}`); return false; }
	const { intro, cierre } = piezas(slug);
	if (!existsSync(intro) || !existsSync(cierre)) {
		console.log(`· ${slug} — faltan piezas: ${intro} / ${cierre}`); return false;
	}
	const dIntro = duracion(intro), dCierre = duracion(cierre);
	const { corte, fin: dCont } = finContenido(src);
	// portada: video animado si existe, si no el PNG como still 1.2s.
	// PORTADA_SKIP salta el arranque de la grabación (~0.3s en blanco +
	// entrada del título): el frame 0 del reel = portada ya compuesta →
	// la miniatura en redes muestra el problema, no un cuadro blanco
	const esVideo = existsSync(portadaMp4);
	const hayPortada = esVideo || existsSync(portadaPng);
	const PORTADA_SKIP = 1.0;
	const dPortada = esVideo ? Math.max(duracion(portadaMp4) - PORTADA_SKIP, 0.6) : 1.2;
	// [portada ⋈ intro] queda como cabeza — los offsets se recorren
	const cabeza = hayPortada ? dPortada - PORTADA_F : 0;
	const off1 = cabeza + dIntro - FADE;              // fade → contenido
	const off2 = off1 + dCont - FADE;                 // fade contenido→cierre
	const total = off2 + dCierre;
	const pre = hayPortada
		? `[3:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,settb=AVTB,fps=30,trim=start=${PORTADA_SKIP}:duration=${dPortada},setpts=PTS-STARTPTS[cv];` +
		  `[4:a]atrim=duration=${dPortada},asetpts=PTS-STARTPTS[ca];` +
		  `[cv][v0]xfade=transition=fade:duration=${PORTADA_F}:offset=${(dPortada - PORTADA_F).toFixed(3)}[vx0];` +
		  `[ca][a0]acrossfade=d=${PORTADA_F}[ax0];`
		: '';
	const cabezaV = hayPortada ? 'vx0' : 'v0', cabezaA = hayPortada ? 'ax0' : 'a0';
	const insumos = ['-i', intro, '-i', src, '-i', cierre];
	if (hayPortada) {
		if (esVideo) insumos.push('-i', portadaMp4);
		else insumos.push('-loop', '1', '-t', String(dPortada), '-i', portadaPng);
		insumos.push('-f', 'lavfi', '-t', String(dPortada), '-i', 'anullsrc=r=48000:cl=stereo');
	}
	execFileSync(FFMPEG, ['-y', '-v', 'error',
		...insumos, '-filter_complex',
		`[0:v]settb=AVTB,fps=30[v0];[1:v]settb=AVTB,fps=30,trim=duration=${corte.toFixed(3)},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=${(dCont - corte).toFixed(3)}[v1];[2:v]settb=AVTB,fps=30[v2];` +
		// CADA audio se estira/recorta a la duración EXACTA de su video con
		// apad+atrim — el encoder recorta silencios finales (intro-ctx: audio
		// 12.85s vs video 14.23s) y ese faltante corría todo el audio del
		// cierre ~1.4s antes → "habla antes de verse"
		`[0:a]apad,atrim=duration=${dIntro.toFixed(3)},asetpts=PTS-STARTPTS[a0];` +
		`[1:a]apad,atrim=duration=${dCont.toFixed(3)},asetpts=PTS-STARTPTS[a1];` + pre +
		`[${cabezaV}][v1]xfade=transition=fade:duration=${FADE}:offset=${off1.toFixed(3)}[vx1];` +
		`[${cabezaA}][a1]acrossfade=d=${FADE}[ax1];` +
		`[vx1][v2]xfade=transition=fade:duration=${FADE}:offset=${off2.toFixed(3)}[v];` +
		// el audio del cierre se retrasa un FADE: sin esto la voz del avatar
		// entra durante el fundido y "habla antes de verse"
		`[2:a]apad,atrim=duration=${dCierre.toFixed(3)},adelay=${FADE * 1000}:all=1[a2];` +
		`[ax1][a2]acrossfade=d=${FADE}[a]`,
		'-map', '[v]', '-map', '[a]',
		'-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
		'-t', total.toFixed(3), dest], { stdio: 'pipe' });
	console.log(`✓ ${slug} → ${dest} (${duracion(dest).toFixed(1)}s · contenido ${dCont.toFixed(1)}s)`);
	return true;
};

let lista;
if (!SLUGS) {
	lista = readdirSync(`${OUT}/fuentes`).filter((f) => f.endsWith('-voz.mp4'))
		.map((f) => f.replace('-voz.mp4', ''));
} else lista = SLUGS;

let hechos = 0;
for (const slug of lista) if (wrap(slug)) hechos++;
console.log(`\n${hechos}/${lista.length} reels envueltos → social/tiktok-meta/*.mp4`);
