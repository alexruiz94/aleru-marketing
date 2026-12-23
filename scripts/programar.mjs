// programar.mjs — convierte social/calendario.json en social/programacion.json:
// un array de payloads listos para createScheduledPost del MCP de Metricool.
//
// Uso (desde marketing/):
//   node scripts/programar.mjs           → emite programacion.json con slots "pendiente"
//   node scripts/programar.mjs --commit  → marca esos slots "programado" en calendario.json
//                                          (correr DESPUÉS de que el MCP confirme los posts)
//
// Reglas (quirks resueltos del MCP): un post = una llamada multi-red;
// reels (.mp4) → REEL en FB/IG + POST en Threads/TikTok; flyers (.png) → POST;
// TikTok exige tiktokData.title (1ª línea del copy ~90c); historia del día →
// post aparte a las 12:00 solo FB+IG type STORY sin texto.
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = resolve(process.cwd());
const SOCIAL = `${ROOT}/social`;
const MEDIA_BASE = 'https://raw.githubusercontent.com/alexruiz94/aleru-marketing/main/social/';

const cal = JSON.parse(readFileSync(`${SOCIAL}/calendario.json`, 'utf8'));
const TZ = cal.tz || 'America/Caracas';
const REDES = cal.redes || ['facebook', 'instagram', 'threads', 'tiktok'];

const copyDe = (slug) => {
	const txt = readFileSync(`${SOCIAL}/copy/${slug}.txt`, 'utf8');
	const m = txt.match(/=== COPY ===\n([\s\S]*?)(?====|$)/);
	return m ? m[1].trim() : '';
};

const esReel = (asset) => /\.mp4$/i.test(asset);

const feedInfo = (slot, text) => ({
	autoPublish: true,
	text,
	media: [`${MEDIA_BASE}${slot.asset}`],
	providers: REDES.map((n) => ({ network: n })),
	publicationDate: { dateTime: slot.fecha, timezone: TZ },
	facebookData: { type: esReel(slot.asset) ? 'REEL' : 'POST' },
	instagramData: { type: esReel(slot.asset) ? 'REEL' : 'POST', showReelOnFeed: true },
	threadsData: { type: 'POST' },
	tiktokData: {
		privacyOption: 'PUBLIC_TO_EVERYONE',
		title: (text.split('\n')[0] || '').slice(0, 90),
		isAigc: false,
	},
});

const storyInfo = (fecha, asset) => ({
	autoPublish: true,
	text: '',
	media: [`${MEDIA_BASE}${asset}`],
	providers: [{ network: 'facebook' }, { network: 'instagram' }],
	publicationDate: { dateTime: `${fecha.slice(0, 11)}12:00:00`, timezone: TZ },
	facebookData: { type: 'STORY' },
	instagramData: { type: 'STORY' },
});

if (process.argv.includes('--commit')) {
	const prog = JSON.parse(readFileSync(`${SOCIAL}/programacion.json`, 'utf8'));
	const hechas = new Set(prog.filter((p) => p.tipo === 'feed').map((p) => `${p.fecha}|${p.pieza}`));
	let n = 0;
	for (const s of cal.posts) {
		if (s.estado === 'pendiente' && hechas.has(`${s.fecha}|${s.pieza}`)) { s.estado = 'programado'; n++; }
	}
	writeFileSync(`${SOCIAL}/calendario.json`, JSON.stringify(cal, null, 2) + '\n');
	writeFileSync(`${SOCIAL}/programacion.json`, '[]\n');
	console.log(`${n} slots marcados 'programado' en calendario.json`);
	process.exit(0);
}

const pend = cal.posts.filter((s) => s.estado === 'pendiente');
const prog = [];
for (const s of pend) {
	const text = s.copy ? copyDe(s.copy) : '';
	prog.push({ fecha: s.fecha, pieza: s.pieza, tipo: 'feed', info: feedInfo(s, text) });
	if (s.historia) {
		prog.push({ fecha: `${s.fecha.slice(0, 11)}12:00:00`, pieza: `${s.pieza}-historia`, tipo: 'historia', info: storyInfo(s.fecha, s.historia) });
	}
}
prog.sort((a, b) => a.fecha.localeCompare(b.fecha));
writeFileSync(`${SOCIAL}/programacion.json`, JSON.stringify(prog, null, 2) + '\n');
console.log(`${pend.length} slots pendientes → ${prog.length} posts → social/programacion.json`);
