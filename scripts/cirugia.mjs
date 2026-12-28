// cirugia.mjs — genera social/temp/cirugia-plan.json: la lista exacta de
// operaciones MCP para migrar la parrilla existente (>= 2026-12-28) a la
// estructura por canal (IG+FB+Threads 10am/18:00 · TikTok solo 12:00 — mejor hora segun Metricool).
//
// Lee: social/calendario.json (nuevo) + social/temp/calendario-viejo.json
//      + social/temp/posts-metricool.json (dump de getScheduledPosts)
// Emite: [{ accion:'update'|'create', id?, uuid?, nota, info }]
// El agente ejecuta el plan llamando updateScheduledPost/createScheduledPost.
import { readFileSync, writeFileSync } from 'fs';
import { copyUniversal } from './copys.mjs';

const SOCIAL = './social';
const TZ = 'America/Caracas';
const MEDIA_BASE = 'https://raw.githubusercontent.com/alexruiz94/aleru-marketing/main/social/';
const REDES_FEED = ['facebook', 'instagram', 'threads'];

const nuevo = JSON.parse(readFileSync(`${SOCIAL}/calendario.json`, 'utf8'));
const viejo = JSON.parse(readFileSync(`${SOCIAL}/temp/calendario-viejo.json`, 'utf8'));
const existentes = JSON.parse(readFileSync(`${SOCIAL}/temp/posts-metricool.json`, 'utf8'));

const porFecha = new Map(existentes.map((p) => [p.fecha, p]));
const slotsNuevos = nuevo.posts.filter((s) => s.fecha >= '2026-12-28');
const slotsViejos = viejo.posts.filter((s) => s.fecha >= '2026-12-28');
const nuevoEn = (fecha) => slotsNuevos.find((s) => s.fecha === fecha);
const viejoEn = (fecha) => slotsViejos.find((s) => s.fecha === fecha);
const dia = (fecha) => fecha.slice(0, 10);

const esReel = (asset) => /\.mp4$/i.test(asset);

const infoFeed = (slot, redes) => {
	const text = slot.copy ? copyUniversal(slot.copy) : '';
	const reel = esReel(slot.asset);
	return {
		autoPublish: true,
		text,
		media: [`${MEDIA_BASE}${slot.asset}`],
		providers: redes.map((n) => ({ network: n })),
		publicationDate: { dateTime: slot.fecha, timezone: TZ },
		...(redes.includes('facebook') ? { facebookData: { type: reel ? 'REEL' : 'POST' } } : {}),
		...(redes.includes('instagram') ? { instagramData: { type: reel ? 'REEL' : 'POST', showReelOnFeed: true } } : {}),
		...(redes.includes('threads') ? { threadsData: { type: 'POST' } } : {}),
		...(redes.includes('tiktok') ? {
			tiktokData: {
				privacyOption: 'PUBLIC_TO_EVERYONE',
				title: (text.split('\n')[0] || '').slice(0, 90),
				isAigc: false,
			},
		} : {}),
	};
};

const infoStory = (fecha, asset) => ({
	autoPublish: true,
	text: '',
	media: [`${MEDIA_BASE}${asset}`],
	providers: [{ network: 'facebook' }, { network: 'instagram' }],
	publicationDate: { dateTime: `${fecha}T12:00:00`, timezone: TZ },
	facebookData: { type: 'STORY' },
	instagramData: { type: 'STORY' },
});

const plan = [];
const upd = (post, info, nota) => plan.push({ accion: 'update', id: String(post.id), uuid: post.uuid, nota, info });
const crea = (info, nota) => plan.push({ accion: 'create', nota, info });

const dias = [...new Set(slotsNuevos.map((s) => dia(s.fecha)))];
for (const d of dias) {
	const n10 = nuevoEn(`${d}T10:00:00`);
	const n18 = nuevoEn(`${d}T18:00:00`);
	const nTT = slotsNuevos.find((s) => s.fecha.startsWith(d) && s.pieza?.startsWith('tt-'));
	const hist = n10?.historia;
	// posts existentes del día
	const e10 = porFecha.get(`${d}T10:00:00`);
	const eStory = porFecha.get(`${d}T12:00:00`);
	const e18 = porFecha.get(`${d}T18:00:00`);
	// en el calendario viejo el `historia` colgaba del slot 18:00
	const vSlotHist = viejoEn(`${d}T18:00:00`);
	const v10 = viejoEn(`${d}T10:00:00`);
	const v18 = viejoEn(`${d}T18:00:00`);

	// -- caso especial 18-ene: los 2 posts viejos son tiktok (ticket@10, fiscal@18)
	if (d === '2027-01-18') {
		if (e10 && nTT) upd(e10, infoFeed(nTT, ['tiktok']), 'ticket@10 → tiktok');
		if (e18 && n18) upd(e18, infoFeed(n18, REDES_FEED), 'fiscal@18 → ig-fb 18:00');
		if (n10) crea(infoFeed(n10, REDES_FEED), 'nuevo 10am factura-digital');
		if (eStory && hist && hist !== vSlotHist?.historia) upd(eStory, infoStory(d, hist), 'historia');
		continue;
	}

	// 10am → slot nuevo 10am
	if (e10 && n10) upd(e10, infoFeed(n10, REDES_FEED), `10am → ${n10.pieza}`);
	else if (n10 && !e10) crea(infoFeed(n10, REDES_FEED), `10am nuevo ${n10.pieza}`);

	// 12pm historia → media nueva si cambió
	if (eStory && hist && hist !== vSlotHist?.historia) upd(eStory, infoStory(d, hist), `historia → ${hist}`);
	else if (!eStory && hist) crea(infoStory(d, hist), `historia nueva ${hist}`);

	// 18:00 → según de dónde venía el asset viejo
	const eraTikTok = v18?.asset?.startsWith('tiktok-meta/');
	if (e18 && eraTikTok) {
		// el post viejo (reel avatar) pasa a ser el slot TikTok 12:00
		if (nTT) upd(e18, infoFeed(nTT, ['tiktok']), `18:00 tiktok → ${nTT.pieza}`);
		if (n18) crea(infoFeed(n18, REDES_FEED), `18:00 nuevo ig-fb ${n18.pieza}`);
	} else if (e18) {
		if (n18) upd(e18, infoFeed(n18, REDES_FEED), `18:00 → ${n18.pieza}`);
		if (nTT) crea(infoFeed(nTT, ['tiktok']), `nuevo tiktok ${nTT.pieza}`);
	} else {
		if (n18) crea(infoFeed(n18, REDES_FEED), `18:00 nuevo ig-fb ${n18.pieza}`);
		if (nTT) crea(infoFeed(nTT, ['tiktok']), `nuevo tiktok ${nTT.pieza}`);
	}
}

plan.sort((a, b) => a.info.publicationDate.dateTime.localeCompare(b.info.publicationDate.dateTime));
writeFileSync(`${SOCIAL}/temp/cirugia-plan.json`, JSON.stringify(plan, null, 1) + '\n');
const resumen = {};
for (const p of plan) resumen[p.accion] = (resumen[p.accion] || 0) + 1;
console.log(JSON.stringify(resumen), '→ social/temp/cirugia-plan.json');
for (const p of plan) console.log(p.accion.padEnd(6), p.info.publicationDate.dateTime, (p.nota || '').padEnd(28), p.info.media[0].split('/').pop(), '|', p.info.providers.map((x) => x.network).join(','));
