// voces.mjs — genera las voces edge-tts de un capítulo del cómic.
// Lee social/comics/<ep>/guion.json y escribe voces/vNN-<voz>.mp3 por
// línea (misma prosodia que comic.mjs). Gratis (edge-tts es-VE).
//
// Uso: node scripts/voces.mjs ep01-el-cuaderno
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const EP = process.argv[2];
if (!EP) { console.log('uso: node voces.mjs <episodio>'); process.exit(1); }
const DIR = `./social/comics/${EP}`;
const guion = JSON.parse(readFileSync(`${DIR}/guion.json`, 'utf8'));
mkdirSync(`${DIR}/voces`, { recursive: true });

// locutor por personaje — MISMA tabla que comic.mjs
const VOCES = {
	narrador: { voz: 'es-VE-PaolaNeural', pitch: '+0Hz' },
	valeria: { voz: 'es-VE-PaolaNeural', pitch: '+0Hz' },
	mateo: { voz: 'es-VE-SebastianNeural', pitch: '+0Hz' },
	carmen: { voz: 'es-VE-PaolaNeural', pitch: '-8Hz' },
	carlos: { voz: 'es-VE-SebastianNeural', pitch: '+15Hz' },
	yeison: { voz: 'es-VE-SebastianNeural', pitch: '+30Hz' },
	ramon: { voz: 'es-VE-SebastianNeural', pitch: '-15Hz' },
};
const EMOCION = {
	neutral: { rate: '+0%', pitch: '+0Hz' },
	preocupado: { rate: '+15%', pitch: '+25Hz' },
	culpa: { rate: '+12%', pitch: '+18Hz' },
	sorpresa: { rate: '+15%', pitch: '+30Hz' },
	seria: { rate: '-12%', pitch: '-10Hz' },
	calma: { rate: '-8%', pitch: '-3Hz' },
	alivio: { rate: '+8%', pitch: '+15Hz' },
	alegre: { rate: '+10%', pitch: '+20Hz' },
	triunfo: { rate: '+12%', pitch: '+25Hz' },
	susurro: { rate: '-8%', pitch: '-8Hz', volume: '-15%' },
};
const normalizarParaVoz = (t) => t
	.replace(/\bBCV\b/g, 'Banco Central de Venezuela')
	.replace(/\bBs\.?\b/g, 'bolívares')
	.replace(/\$(\d+)/g, '$1 dólares');

const pitchNum = (p) => parseInt(p, 10) || 0;
for (const [i, l] of guion.lineas.entries()) {
	const v = VOCES[l.voz] ?? VOCES.narrador;
	const em = EMOCION[l.emocion ?? 'neutral'] ?? EMOCION.neutral;
	const mp3 = `${DIR}/voces/v${String(i).padStart(2, '0')}-${l.voz}.mp3`;
	if (existsSync(mp3)) { console.log(`${mp3.split('/').pop()} … (ya existe)`); continue; }
	const pitchFinal = `${pitchNum(v.pitch) + pitchNum(em.pitch) >= 0 ? '+' : ''}${pitchNum(v.pitch) + pitchNum(em.pitch)}Hz`;
	const rateFinal = em.rate;
	const cmd = ['--voice', v.voz, '--rate', rateFinal, '--pitch', pitchFinal,
		'--text', normalizarParaVoz(l.texto), '--write-media', mp3];
	if (em.volume) cmd.push('--volume', em.volume);
	try {
		execFileSync('edge-tts', cmd, { stdio: 'pipe' });
		console.log(`${mp3.split('/').pop()} ok`);
	} catch (e) { console.error(`✗ línea ${i}: ${String(e).slice(0, 120)}`); }
}
// cierre de marca como audio aparte (lo agrega el montaje)
const cierre = `${DIR}/voces/v99-cierre.mp3`;
if (!existsSync(cierre)) {
	execFileSync('edge-tts', ['--voice', 'es-VE-PaolaNeural', '--rate', '-8%',
		'--text', 'aleru, tu negocio en orden.', '--write-media', cierre], { stdio: 'pipe' });
	console.log('v99-cierre ok');
}
console.log('listo — voces en', `${DIR}/voces/`);
