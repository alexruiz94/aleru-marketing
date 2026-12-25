// comic.mjs — episodio dramatizado del cómic "Mateo y Valeria".
// Lee social/comics/<ep>/guion.json + las páginas PNG y genera
// <ep>-capitulo.mp4 (1080×1920). Estilo "lectura guiada":
//   · La página va montada sobre el layout blanco de marca (TEMA)
//     con la «a» de aleru en la esquina superior derecha.
//   · La cámara encuadra la viñeta del que habla; entre líneas de la
//     misma página SE ARRASTRA (pan+zoom animado con easing) — como
//     si alguien agarrara la imagen y la llevara al nuevo cuadro.
//   · Cambio de página = parpadeo a blanco.
//   · Tarjeta final idéntica al cierre de los reels (wordmark + pill).
// Voces edge-tts es-VE con prosodia por emoción; sin subtítulos
// (los globos se leen); --subs los activa si se quieren.
//
// Uso: node comic.mjs ep01-fiados [--subs] [--motor edge|fal]
//   --subs     quema subtítulos con nombre de personaje (opcional)
//   --motor    edge (defecto, es-VE) · fal (MiniMax experimental)
//
// guion.json:
//   { "titulo": "...", "lineas": [
//     { "pagina": "01.png", "voz": "mateo", "emocion": "preocupado",
//       "rect": [0.4, 0, 0.42, 0.48], "texto": "..." } ] }
// rect = [x,y,w,h] normalizado — la viñeta/zona del que habla.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { FFMPEG, duracion, iniciarMedia, paso, TEMA, MARCA } from './lib-social.mjs';
import { resolve } from 'node:path';

const EP = process.argv[2];
if (!EP || EP.startsWith('--')) {
	console.log('uso: node comic.mjs <episodio> [--preview] [--subs] [--motor edge|fal]');
	process.exit(1);
}
const args = process.argv.slice(3);
const conSubs = args.includes('--subs');
const rate = args.includes('--rate') ? args[args.indexOf('--rate') + 1] : '+25%';
const motor = args.includes('--motor') ? args[args.indexOf('--motor') + 1] : 'edge';
let FAL_KEY = null;
if (motor === 'fal') {
	FAL_KEY = Object.fromEntries(
		readFileSync('./.env', 'utf8').split('\n')
			.map((l) => l.split('=')).filter((p) => p.length >= 2)
			.map(([k, ...v]) => [k.trim(), v.join('=').trim()]))?.FAL_KEY;
	if (!FAL_KEY) { console.error('Falta FAL_KEY en .env — usa --motor edge'); process.exit(1); }
}

const DIR = `./social/comics/${EP}`;
const TEMP = './social/temp';
const CIERRE = 'aleru, tu negocio en orden.';
const W = 1080, H = 1920, FPS = 30, PAUSA = 0.22;
const PAN_SEG = 0.55;          // duración del arrastre entre viñetas (seg)
const AR_CAM = W / H;          // 9:16 — la ventana cubre todo el frame

// locutor por personaje — edge: voz neural es-VE + pitch
const VOCES = {
	narrador: { voz: 'es-VE-PaolaNeural', pitch: '+0Hz', fal: 'Calm_Woman' },
	valeria: { voz: 'es-VE-PaolaNeural', pitch: '+0Hz', fal: 'Wise_Woman' },
	mateo: { voz: 'es-VE-SebastianNeural', pitch: '+0Hz', fal: 'Casual_Guy' },
	carmen: { voz: 'es-VE-PaolaNeural', pitch: '-8Hz', fal: 'Abbess' },
	carlos: { voz: 'es-VE-SebastianNeural', pitch: '+15Hz', fal: 'Friendly_Person' },
	yeison: { voz: 'es-VE-SebastianNeural', pitch: '+30Hz', fal: 'Decent_Boy' },
	ramon: { voz: 'es-VE-SebastianNeural', pitch: '-15Hz', fal: 'Patient_Grandpa' },
};
const ETIQUETA = { narrador: '', valeria: 'Valeria: ', mateo: 'Mateo: ', carmen: 'Doña Carmen: ', carlos: 'Carlos: ', yeison: 'Yeison: ', ramon: 'Don Ramón: ' };

// emoción por línea → prosodia edge-tts (rate/pitch/volume)
const EMOCION = {
	neutral: { rate: '+0%', pitch: '+0Hz', fal: 'neutral' },
	preocupado: { rate: '+15%', pitch: '+25Hz', fal: 'fearful' },
	culpa: { rate: '+12%', pitch: '+18Hz', fal: 'sad' },
	sorpresa: { rate: '+15%', pitch: '+30Hz', fal: 'surprised' },
	seria: { rate: '-12%', pitch: '-10Hz', fal: 'neutral' },
	calma: { rate: '-8%', pitch: '-3Hz', fal: 'neutral' },
	alivio: { rate: '+8%', pitch: '+15Hz', fal: 'happy' },
	alegre: { rate: '+10%', pitch: '+20Hz', fal: 'happy' },
	triunfo: { rate: '+12%', pitch: '+25Hz', fal: 'happy' },
	susurro: { rate: '-8%', pitch: '-8Hz', volume: '-15%', fal: 'neutral' },
};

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

// ---------- marca / canvas ----------
const MARCA_A = readFileSync('./brand/marca-a.svg', 'utf8').replaceAll('#0C1F18', MARCA.esmeralda);
const WORDMARK = readFileSync('./brand/logo-wordmark.svg', 'utf8');
const ARROW = `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`;

// «a» de marca sobre chip blanco — flota siempre encima del cómic
const marcaHTML = `<!doctype html><html><head><meta charset="utf-8"><style>
	* { margin:0; box-sizing:border-box }
	body { width:160px; height:160px; background:transparent;
		display:flex; align-items:center; justify-content:center }
	.chip { width:156px; height:156px; border-radius:32px; background:rgba(255,255,255,.96);
		border:4px solid rgba(14,159,110,.85);
		box-shadow:0 14px 38px rgba(12,31,24,.38); display:flex; align-items:center; justify-content:center }
	.chip svg { width:96px; display:block }
</style></head><body><div class="chip">${MARCA_A}</div></body></html>`;

// tarjeta final — idéntica al cierre de los reels (.end de reels-ads)
const cardHTML = `<!doctype html><html><head><meta charset="utf-8"><style>
	* { margin:0; box-sizing:border-box }
	body { width:${W}px; height:${H}px; background:${TEMA.bg};
		display:flex; flex-direction:column; align-items:center; justify-content:center }
	.word { width:460px }
	.word svg { width:100%; display:block }
	.cta { margin-top:72px; background:${MARCA.esmeralda}; color:#fff; font-family:'Segoe UI',sans-serif;
		font-size:46px; font-weight:700; padding:26px 54px; border-radius:999px; letter-spacing:1px;
		box-shadow:0 24px 60px rgba(14,159,110,.35); display:flex; align-items:center; gap:18px }
	.cta svg { width:40px; height:40px }
</style></head><body>
	<div class="word">${WORDMARK}</div>
	<div class="cta">aleruapp.com ${ARROW}</div>
</body></html>`;

const docs = new Map();
const { srv, url: baseUrl } = await iniciarMedia(docs);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const shot = async (doc, out, w = W, h = H, transparente = false) => {
	docs.set('/shot', doc);
	const ctx = await browser.newContext({ viewport: { width: w, height: h } });
	const p = await ctx.newPage();
	await p.goto(`${baseUrl}/shot`, { waitUntil: 'networkidle' });
	await p.evaluate(() => document.fonts.ready);
	await paso(p, 250);
	await p.screenshot({ path: out, omitBackground: transparente });
	await ctx.close();
};
const marcaPng = `${TEMP}/comic/${EP}-marca.png`;
const cardPng = `${TEMP}/comic/${EP}-card.png`;
await shot(marcaHTML, marcaPng, 160, 160, true);
await shot(cardHTML, cardPng);
await browser.close();
srv.close();

// ---------- cámara ----------
// dimensiones de cada página (PNG IHDR, bytes 16-24)
const dimPng = (f) => { const b = readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
const dimPag = new Map();
for (const l of guion.lineas) {
	if (!dimPag.has(l.pagina)) {
		const src = `${DIR}/${l.pagina}`;
		if (!existsSync(src)) { console.error(`falta ${src}`); process.exit(1); }
		dimPag.set(l.pagina, dimPng(src));
	}
}
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
const ffmpeg = (a) => execFileSync(FFMPEG, a, { stdio: 'pipe' });

// limpieza de página — DETECTA el margen blanco real de cada página
// (los 4 bordes) y lo recorta; la marca "Gemini Notebook" vive en el
// margen inferior, así que cae sola. Funciona para cualquier episodio
// futuro sin importar el tamaño del borde. Los rect del guion vienen
// en coords de la página original y se remapean a la imagen limpia.
const bboxBlanco = (src, w, h) => {
	const buf = execFileSync(FFMPEG, ['-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
		{ stdio: 'pipe', maxBuffer: w * h * 4 });
	const blanco = (x, y) => {
		const o = (y * w + x) * 3;
		return buf[o] > 242 && buf[o + 1] > 242 && buf[o + 2] > 242;
	};
	// una fila/col es "vacía" si <3% de sus muestras son no-blancas —
	// el borde del cómic es oscuro de punta a punta (>80%), mientras la
	// marca de agua en el margen son trazos finos (~2%): no la detecta
	// como contenido y el recorte la deja fuera
	const umbral = (n) => Math.max(6, Math.round(n * 0.05));
	const filaVacia = (y) => { let n = 0; for (let x = 0; x < w; x += 4) if (!blanco(x, y)) n++; return n < umbral(w / 4); };
	const colVacia = (x) => { let n = 0; for (let y = 0; y < h; y += 4) if (!blanco(x, y)) n++; return n < umbral(h / 4); };
	let top = 0, bot = h - 1, left = 0, right = w - 1;
	while (top < h && filaVacia(top)) top++;
	while (bot > top && filaVacia(bot)) bot--;
	while (left < w && colVacia(left)) left++;
	while (right > left && colVacia(right)) right--;
	return { x: left, y: top, w: right - left + 1, h: bot - top + 1 };
};

const limpia = new Map();
for (const [pagina, d0] of dimPag) {
	const src = `${DIR}/${pagina}`;
	const bb = bboxBlanco(src, d0.w, d0.h);
	const out = `${TEMP}/comic/${EP}-${pagina.replace(/\W+/g, '')}-clean.png`;
	// padding blanco 4% por lado: la ventana de cámara puede pasar el
	// borde del arte sin cortar globos/texto que tocan el filo
	const pad = Math.round(bb.w * 0.04);
	ffmpeg(['-y', '-i', src, '-vf',
		`crop=w=${bb.w}:h=${bb.h}:x=${bb.x}:y=${bb.y},pad=w=${bb.w + pad * 2}:h=${bb.h + pad * 2}:x=${pad}:y=${pad}:color=white`,
		'-frames:v', '1', out]);
	const d = dimPng(out);
	limpia.set(pagina, { src: out, w: d.w, h: d.h, ox: bb.x - pad, oy: bb.y - pad, ow: d0.w, oh: d0.h });
	console.log(`${pagina} → margen ${d0.w - d.w}×${d0.h - d.h}px quitado`);
}

// vista de cámara por línea: ventana 9:16 que ABRAZA el cuadro —
// llena el frame con la viñeta, no con la página. Si el cuadro es
// más ancho/alto que la ventana, la cámara lo RECORRE (pan de
// lectura estilo motion-comic) durante la línea.
const views = guion.lineas.map((l) => {
	const r0 = l.rect ?? [0, 0, 1, 1];
	// rect de la página original → coords de la imagen limpia
	const L = limpia.get(l.pagina);
	const r = [(r0[0] * L.ow - L.ox) / L.w, (r0[1] * L.oh - L.oy) / L.h, r0[2] * L.ow / L.w, r0[3] * L.oh / L.h];
	const { w: pw, h: ph, src } = L;
	const rw = r[2] * pw, rh = r[3] * ph;
	const cx = (r[0] + r[2] / 2) * pw, cy = (r[1] + r[3] / 2) * ph;
	// alto: cubre el ancho si cabe; si el cuadro es muy ancho se
	// limita el zoom a ~2.4× su alto y se panifica el resto
	const fitW = rw * 1.06 / AR_CAM;
	const winH = Math.min(ph, Math.max(rh * 1.06, Math.min(fitW, rh * 2.4)));
	const winW = winH * AR_CAM;
	let x = clamp(cx - winW / 2, 0, pw - winW), x2 = x;
	let y = clamp(cy - winH / 2, 0, ph - winH), y2 = y;
	// pan intra-cuadro: asienta en el borde de lectura y deriva al otro
	if (winW < rw) {
		const xl = clamp(r[0] * pw - rw * 0.02, 0, pw - winW);
		const xr = clamp(r[0] * pw + rw - winW + rw * 0.02, 0, pw - winW);
		if (xl < xr) { x = xl; x2 = xr; }
	}
	if (winH < rh) {
		const yt = clamp(r[1] * ph - rh * 0.02, 0, ph - winH);
		const yb = clamp(r[1] * ph + rh - winH + rh * 0.02, 0, ph - winH);
		if (yt < yb) { y = yt; y2 = yb; }
	}
	return { pagina: l.pagina, winW, winH, cx, cy, x, y, x2, y2, pw, ph, src };
});

// vista de arranque de un segmento: misma página → arranca donde
// terminó la línea anterior y arrastra al nuevo cuadro; cambio de
// página → arranca ya en la nueva (el parpadeo cubre el corte)
const vistaInicio = (i) => {
	const v = views[i];
	if (i === 0 || views[i - 1].pagina !== v.pagina) return v;
	const p = views[i - 1];
	return { ...p, x: p.x2, y: p.y2 };
};

// ---------- TTS ----------
async function ttsLinea(l, v, em, mp3) {
	if (motor === 'fal') {
		const res = await fetch('https://fal.run/fal-ai/minimax/speech-02-hd', {
			method: 'POST',
			headers: { Authorization: `Key ${FAL_KEY}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({
				text: normalizarParaVoz(l.texto),
				voice_setting: { voice_id: v.fal, speed: 1, vol: 1, pitch: 0, emotion: em.fal },
				audio_setting: { format: 'mp3', sample_rate: 44100, bitrate: 128000 },
				language_boost: 'Spanish',
			}),
		});
		if (!res.ok) throw new Error(`fal TTS HTTP ${res.status}: ${(await res.text()).slice(0, 150)}`);
		const data = await res.json();
		const url = data.audio?.url ?? data.audio_url ?? data.url;
		if (!url) throw new Error('fal TTS sin audio en respuesta');
		const bin = await fetch(url);
		writeFileSync(mp3, Buffer.from(await bin.arrayBuffer()));
		return;
	}
	const pitchNum = (p) => parseInt(p, 10) || 0;
	const pitchFinal = `${pitchNum(v.pitch) + pitchNum(em.pitch) >= 0 ? '+' : ''}${pitchNum(v.pitch) + pitchNum(em.pitch)}Hz`;
	const rateSum = pitchNum(rate) + pitchNum(em.rate);
	const rateFinal = `${rateSum >= 0 ? '+' : ''}${rateSum}%`;
	const cmd = ['--voice', v.voz, '--rate', rateFinal, '--pitch', pitchFinal,
		'--text', normalizarParaVoz(l.texto), '--write-media', mp3];
	if (em.volume) cmd.push('--volume', em.volume);
	execFileSync('edge-tts', cmd, { stdio: 'pipe' });
}

// duración de cada línea dicta su plano
let t = 0.4;
const pistas = [], cues = [];
for (const [i, l] of guion.lineas.entries()) {
	const v = VOCES[l.voz] ?? VOCES.narrador;
	const em = EMOCION[l.emocion ?? 'neutral'] ?? EMOCION.neutral;
	const mp3 = `${TEMP}/comic/${EP}-linea-${String(i).padStart(2, '0')}-${motor}.mp3`;
	if (!existsSync(mp3)) await ttsLinea(l, v, em, mp3);
	const d = duracion(mp3);
	pistas.push({ mp3, ini: t, dur: d, view: i });
	cues.push({ ini: t, fin: t + d, texto: `${ETIQUETA[l.voz] ?? ''}${l.texto}` });
	t += d + PAUSA;
}
const cierreMp3 = `${TEMP}/comic/${EP}-cierre-${motor}.mp3`;
if (!existsSync(cierreMp3)) await ttsLinea({ texto: CIERRE }, VOCES.narrador, EMOCION.calma, cierreMp3);
const dCierre = duracion(cierreMp3);
const iniCierre = t + 0.6;
cues.push({ ini: iniCierre, fin: iniCierre + dCierre, texto: 'aleru, tu negocio en orden.' });
const totalSeg = iniCierre + dCierre + 1.4;

// ---------- segmentos ----------
// cámara: easing smoothstep del arrastre (misma página) — el fundido a
// blanco solo aparece cuando cambia de página (o entra la tarjeta)
const segs = [], whooshTiempos = [], tickTiempos = [];
let cursor = 0;
const planos = pistas.map((p, i) => ({ i, ini: p.ini }));
planos.push({ i: -1, ini: t }); // tarjeta
for (const [k, pl] of planos.entries()) {
	const segDur = (planos[k + 1]?.ini ?? totalSeg) - cursor;
	const seg = `${TEMP}/comic/${EP}-seg-${String(k).padStart(2, '0')}.mp4`;
	const frames = Math.ceil(segDur * FPS);
	const esCard = pl.i === -1;
	const v = esCard ? null : views[pl.i];
	const cambioPagina = esCard || pl.i === 0 || views[pl.i - 1].pagina !== v.pagina;
	if (cambioPagina) whooshTiempos.push(cursor);
	else tickTiempos.push(cursor);
	const proxCambio = esCard ? false : (planos[k + 1]?.i === -1 || views[planos[k + 1].i].pagina !== v.pagina);

	if (esCard) {
		ffmpeg(['-y', '-loop', '1', '-i', cardPng, '-vf',
			`fade=t=in:st=0:d=0.4:color=white`,
			'-t', segDur.toFixed(3), '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
			'-pix_fmt', 'yuv420p', '-an', seg]);
	} else {
		const v0 = vistaInicio(pl.i);
		const T = Math.min(Math.round(PAN_SEG * FPS), Math.round(frames * 0.55));
		// fase 1: easing smoothstep del arrastre al cuadro (v0 → vista);
		// fase 2: pan de lectura intra-cuadro (vista → x2/y2) con leve
		// push-in de zoom — el cuadro nunca queda plano
		const e = `pow(min(n/${T}\\,1)\\,2)*(3-2*min(n/${T}\\,1))`;
		const q = `min(max(n-${T}\\,0)/(${frames}-${T})\\,1)`;
		const lerp3 = (a, b, c) => `(${a.toFixed(1)}+(${(b - a).toFixed(1)})*${e}+(${(c - b).toFixed(1)})*${q})`;
		const fades = [
			cambioPagina ? `fade=t=in:st=0:d=0.4:color=white` : '',
			proxCambio || planos[k + 1]?.i === -1 ? `fade=t=out:st=${Math.max(0, segDur - 0.4).toFixed(2)}:d=0.4:color=white` : '',
		].filter(Boolean).join(',');
		ffmpeg(['-y', '-loop', '1', '-i', v.src, '-loop', '1', '-i', marcaPng, '-filter_complex',
			`[0:v]crop=w='${lerp3(v0.winW, v.winW, v.winW * 0.96)}':h='${lerp3(v0.winH, v.winH, v.winH * 0.96)}':x='${lerp3(v0.x, v.x, v.x2)}':y='${lerp3(v0.y, v.y, v.y2)}',` +
			`scale=${W}:${H},eq=saturation=1.06:contrast=1.02,noise=alls=4:allf=t,vignette=angle=PI/7[win];` +
			`[1:v]format=rgba[mk];[win][mk]overlay=x=W-w-40:y=40:shortest=1${fades ? `,${fades}` : ''}[o]`,
			'-map', '[o]', '-t', segDur.toFixed(3), '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
			'-pix_fmt', 'yuv420p', '-an', seg]);
	}
	segs.push(seg);
	cursor += segDur;
}
const lista = `${TEMP}/comic/${EP}-lista.txt`;
writeFileSync(lista, segs.map((s) => `file '${resolve(s).replace(/\\/g, '/')}'`).join('\n'));

// ---------- mezcla final ----------
// whoosh sintetizado (ruido pink filtrado con envolvente) en cada
// parpadeo de cambio de página
const whoosh = `${TEMP}/comic/whoosh.wav`;
if (!existsSync(whoosh)) ffmpeg(['-y', '-f', 'lavfi', '-i',
	'anoisesrc=color=pink:d=0.45:sample_rate=44100', '-af',
	'lowpass=f=700,afade=t=in:st=0:d=0.18:curve=tri,afade=t=out:st=0.18:d=0.27:curve=tri,volume=0.5', whoosh]);

// tick suave al arrastrar entre viñetas de la misma página
const tick = `${TEMP}/comic/tick.wav`;
if (!existsSync(tick)) ffmpeg(['-y', '-f', 'lavfi', '-i',
	'anoisesrc=color=pink:d=0.10:sample_rate=44100', '-af',
	'highpass=f=900,lowpass=f=3200,afade=t=in:st=0:d=0.015:curve=tri,afade=t=out:st=0.03:d=0.07:curve=tri,volume=0.18', tick]);

const musica = readdirSync('./social/audio').filter((f) => f.endsWith('.mp3'))[0];
const inputs = ['-f', 'concat', '-safe', '0', '-i', lista];
if (musica) inputs.push('-stream_loop', '-1', '-i', `./social/audio/${musica}`);
for (const p of pistas) inputs.push('-i', p.mp3);
inputs.push('-i', cierreMp3);
if (whooshTiempos.length) inputs.push('-i', whoosh);
if (tickTiempos.length) inputs.push('-i', tick);
const baseIdx = musica ? 2 : 1;
const idxCierre = baseIdx + pistas.length;
const idxWhoosh = idxCierre + 1;
const idxTick = idxWhoosh + (whooshTiempos.length ? 1 : 0);
const filtros = [];
if (musica) filtros.push(`[1:a]volume=0.10[mus]`);
pistas.forEach((p, i) => filtros.push(`[${baseIdx + i}:a]adelay=${Math.round(p.ini * 1000)}|${Math.round(p.ini * 1000)}[l${i}]`));
filtros.push(`[${idxCierre}:a]adelay=${Math.round(iniCierre * 1000)}|${Math.round(iniCierre * 1000)}[cie]`);
const whooshTags = whooshTiempos.map((_, i) => `[w${i}]`).join('');
if (whooshTiempos.length) {
	filtros.push(`[${idxWhoosh}:a]asplit=${whooshTiempos.length}${whooshTags}`);
	whooshTiempos.forEach((ti, i) => filtros.push(`[w${i}]adelay=${Math.round(ti * 1000)}|${Math.round(ti * 1000)}[wd${i}]`));
}
const tickTags = tickTiempos.map((_, i) => `[t${i}]`).join('');
if (tickTiempos.length) {
	filtros.push(`[${idxTick}:a]asplit=${tickTiempos.length}${tickTags}`);
	tickTiempos.forEach((ti, i) => filtros.push(`[t${i}]adelay=${Math.round(ti * 1000)}|${Math.round(ti * 1000)}[td${i}]`));
}
const mezcla = `${musica ? '[mus]' : ''}${pistas.map((_, i) => `[l${i}]`).join('')}[cie]${whooshTiempos.map((_, i) => `[wd${i}]`).join('')}${tickTiempos.map((_, i) => `[td${i}]`).join('')}`;
filtros.push(`${mezcla}amix=inputs=${pistas.length + 1 + whooshTiempos.length + tickTiempos.length + (musica ? 1 : 0)}:duration=first:dropout_transition=2[a]`);

if (conSubs) {
	const srt = cues.map((c, i) => `${i + 1}\n${srtTime(c.ini)} --> ${srtTime(c.fin)}\n${c.texto}`).join('\n\n');
	const srtPath = `${TEMP}/comic/${EP}-subs.srt`;
	writeFileSync(srtPath, srt + '\n', 'utf8');
	filtros.push(`[0:v]subtitles='${srtPath.replace(/\\/g, '/')}':force_style='FontSize=8,PrimaryColour=&HFFFFFF,BorderStyle=4,BackColour=&H96000000,Outline=0,Shadow=0,MarginV=55,Alignment=2'[vout]`);
} else {
	filtros.push('[0:v]null[vout]');
}

const dest = `${DIR}/${EP}-capitulo.mp4`;
const cmd = ['-y', ...inputs, '-filter_complex', filtros.join(';'),
	'-map', '[vout]', '-map', '[a]',
	'-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-c:a', 'aac', '-b:a', '128k',
	'-t', totalSeg.toFixed(2), dest];
try {
	execFileSync(FFMPEG, cmd, { stdio: 'pipe' });
	console.log(`✓ ${EP} → ${dest} (${totalSeg.toFixed(1)}s, ${guion.lineas.length} líneas) [${motor}]`);
	console.log(`  voces: ${[...new Set(guion.lineas.map((l) => l.voz))].join(', ')}`);
} catch (e) {
	console.error(`✗ ffmpeg falló — ${String(e.stderr ?? e).slice(-800)}`);
}
