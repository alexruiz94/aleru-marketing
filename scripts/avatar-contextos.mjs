// avatar-contextos.mjs — ensambla las piezas por contexto:
//   intro-<ctx>-full.mp4  = clip kling (hablado) + boot.mp4 (arranque del sistema)
//   cierre-<ctx>-full.mp4 = clip kling (acción+línea) + hold del end-card 3s
// SFX: riser al entrar el boot, whoosh al entrar el end-card, ambiente debajo.
// Uso: node avatar-contextos.mjs [ctx1,ctx2|todos]
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { FFMPEG, duracion } from './lib-social.mjs';

const AV = './social/tiktok-meta/avatar';
const BOOT = `${AV}/boot.mp4`;
const ENDCARD = `${AV}/endcard.png`;
const RISER = `${AV}/sfx-riser.mp3`;
const WHOOSH = `${AV}/sfx-whoosh.mp3`;
const AMBIENTE = `${AV}/sfx-ambiente.mp3`;
const FADE = 0.4;

const CTX = ['mostrador', 'cocina', 'vitrina', 'tienda', 'camara'];
const args = process.argv.slice(2);
const lista = args.length && args[0] !== 'todos' ? args[0].split(',') : CTX;

const esIntro = (ctx) => ['mostrador', 'cocina', 'vitrina'].includes(ctx);

const clipDe = (ctx) => `${AV}/clip-${ctx}.mp4`;

// intro: hablado + toma la pantalla del local + boot
// — toma-<ctx>.mp4 es un i2v que arranca del último frame del clip
//   (match cut) y termina dentro de la pantalla oscura del
//   dispositivo del contexto (TPV / KDS / teléfono); el boot enciende
const intro = (ctx) => {
	const clip = clipDe(ctx), toma = `${AV}/toma-${ctx}.mp4`, dest = `${AV}/intro-${ctx}-full.mp4`;
	if (!existsSync(clip)) { console.log(`· intro-${ctx} — falta ${clip}`); return false; }
	if (!existsSync(toma)) { console.log(`· intro-${ctx} — falta ${toma}`); return false; }
	const dClip = duracion(clip), dToma = duracion(toma), dBoot = duracion(BOOT);
	const CUT = 0.2;  // fundido mínimo para disimular el seam del match cut
	const total = dClip - CUT + dToma - FADE + dBoot;
	const tToma = dClip - CUT;
	const tBoot = tToma + dToma - FADE;
	// whoosh cuando entra la cámara a la pantalla, riser sube al boot
	const tRiser = Math.max(0, tBoot - 1.6);
	execFileSync(FFMPEG, ['-y', '-v', 'error',
		'-i', clip, '-i', toma,
		'-i', BOOT, '-i', RISER, '-i', AMBIENTE, '-i', WHOOSH,
		'-f', 'lavfi', '-t', (dToma + dBoot).toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo',
		'-filter_complex',
		`[0:v]settb=AVTB,fps=30,scale=1080:1920[v0];` +
		`[1:v]settb=AVTB,fps=30,scale=1080:1920[vp];` +
		`[2:v]settb=AVTB,fps=30,scale=1080:1920[v1];` +
		`[v0][vp]xfade=transition=fade:duration=${CUT}:offset=${tToma.toFixed(3)}[vx];` +
		`[vx][v1]xfade=transition=fade:duration=${FADE}:offset=${tBoot.toFixed(3)}[v];` +
		`[3:a]adelay=${Math.round(tRiser * 1000)}|${Math.round(tRiser * 1000)}[r];` +
		`[4:a]atrim=duration=${total.toFixed(3)},asetpts=PTS-STARTPTS,volume=0.35[amb];` +
		`[5:a]adelay=${Math.round((tToma + 0.8) * 1000)}|${Math.round((tToma + 0.8) * 1000)}[w];` +
		`[0:a]aformat=channel_layouts=stereo[a0];[6:a]aformat=channel_layouts=stereo[a1];` +
		`[a0][a1]acrossfade=d=${CUT}[ax];[ax][r][w][amb]amix=inputs=4:duration=first[a]`,
		'-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
		'-c:a', 'aac', '-t', total.toFixed(3), dest], { stdio: 'pipe' });
	console.log(`✓ intro-${ctx}-full.mp4 (${duracion(dest).toFixed(1)}s)`);
	return true;
};

// cierre: acción hablada + (fade) hold del end-card — whoosh en el pase
const cierre = (ctx) => {
	const clip = clipDe(ctx), dest = `${AV}/cierre-${ctx}-full.mp4`;
	if (!existsSync(clip)) { console.log(`· cierre-${ctx} — falta ${clip}`); return false; }
	const dClip = duracion(clip), HOLD = 3.0;
	const total = dClip - FADE + HOLD;
	execFileSync(FFMPEG, ['-y', '-v', 'error',
		'-i', clip, '-loop', '1', '-t', String(HOLD), '-i', ENDCARD, '-i', WHOOSH, '-i', AMBIENTE,
		'-filter_complex',
		`[0:v]settb=AVTB,fps=30,scale=1080:1920[v0];[1:v]settb=AVTB,fps=30,scale=1080:1920[v1];` +
		`[v0][v1]xfade=transition=fade:duration=${FADE}:offset=${(dClip - FADE).toFixed(3)}[v];` +
		`[2:a]adelay=${Math.round((dClip - FADE) * 1000)}|${Math.round((dClip - FADE) * 1000)}[w];` +
		`[3:a]atrim=duration=${total.toFixed(3)},asetpts=PTS-STARTPTS,volume=0.35[amb];` +
		`[0:a]aformat=channel_layouts=stereo[a0];` +
		`[a0]apad=whole_dur=${total.toFixed(3)}[ax];[ax][w][amb]amix=inputs=3:duration=first[a]`,
		'-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
		'-c:a', 'aac', '-t', total.toFixed(3), dest], { stdio: 'pipe' });
	console.log(`✓ cierre-${ctx}-full.mp4 (${duracion(dest).toFixed(1)}s)`);
	return true;
};

let hechos = 0;
for (const ctx of lista) hechos += (esIntro(ctx) ? intro : cierre)(ctx) ? 1 : 0;
console.log(`\n${hechos}/${lista.length} piezas ensambladas → social/tiktok-meta/avatar/`);
