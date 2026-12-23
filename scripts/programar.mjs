// programar.mjs — genera social/PROGRAMACION.md: cada slot pendiente del
// CALENDARIO.md con su asset y los copys por red inline, listo para
// copiar-pegar en Metricool. Todo → IG+FB+Threads+TikTok (TikTok acepta
// posts de foto vía API — flyers van igual); historia del día → IG story.
// (desde assets/) — `--hoy` imprime también solo lo de hoy por consola.
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = resolve(process.cwd());
const SOCIAL = `${ROOT}/social`;
const HOY = new Date().toLocaleDateString('es-VE', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');

const lineas = readFileSync(`${SOCIAL}/CALENDARIO.md`, 'utf8').split('\n');
const slots = [];
for (const l of lineas) {
	const m = l.match(/^\|\s*([^|]+?)\s*\|\s*(\d+\s*(?:am|pm)|—)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/);
	if (!m || m[1].includes('✅')) continue;
	slots.push({ dia: m[1].trim(), franja: m[2].trim(), pieza: m[3].trim(), asset: m[4].trim(), copy: m[5].trim(), historia: m[6].trim() });
}

const seccion = (txt, red) => {
	const m = txt.match(new RegExp(`=== ${red} ===\\n([\\s\\S]*?)(?====|$)`));
	return m ? m[1].trim() : '(sin sección)';
};

let out = `# PROGRAMACIÓN — aleru (generado ${new Date().toLocaleDateString('es-VE')})\n\n`;
out += `Un slot = un post en Metricool (Planificación → nuevo). Asset con ruta\n`;
out += `completa, copy universal listo para pegar una vez en la pestaña\n`;
out += `"Plantilla" (aplica a todas las redes). Todo → IG+FB+Threads+TikTok\n`;
out += `(TikTok acepta posts de foto vía API) · 📖 = historia del día (IG ~12pm).\n\n`;
const bloques = {};
for (const s of slots) {
	const copyTxt = s.copy !== '—' ? readFileSync(`${SOCIAL}/${s.copy}`, 'utf8') : null;
	const b = `## ${s.dia} · ${s.franja} — ${s.pieza}\n\n` +
		`**Asset:** \`${ROOT.replace(/\\/g, '/')}/${s.asset.startsWith('social') ? '' : 'social/'}${s.asset.replace(/^(social\/)/, '')}\`\n\n` +
		(copyTxt ? `**Copy (pegar en "Plantilla" — aplica a las 4 redes):**\n\`\`\`\n${seccion(copyTxt, 'COPY')}\n\`\`\`\n\n` : '_(sin copy — revisar nota)_\n\n') +
		(s.historia !== '—' ? `📖 **Historia del día:** \`${ROOT.replace(/\\/g, '/')}/social/${s.historia.replace(/^(social\/)/, '')}\`\n\n` : '') +
		`---\n\n`;
	(bloques[s.dia] ??= []).push(b);
	out += b;
}

writeFileSync(`${SOCIAL}/PROGRAMACION.md`, out);
console.log(`${slots.length} slots → social/PROGRAMACION.md`);

if (process.argv.includes('--hoy')) {
	const hoy = Object.entries(bloques).find(([d]) => d.toLowerCase().includes(HOY.toLowerCase().split(',')[0].trim()));
	console.log(hoy ? `\n${hoy[1].join('\n')}` : `\n(nada programado para ${HOY})`);
}
