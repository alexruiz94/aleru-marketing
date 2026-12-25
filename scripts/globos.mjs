// globos.mjs — compone los globos de diálogo sobre los cuadros de un
// capítulo del cómic LA ESQUINA.
//
// Lee social/comics/<ep>/guion.json y por cada línea que tenga "pos"
// dibuja su texto como globo (voz de personaje) o letrero (narrador)
// sobre el cuadro FUENTE (pagina sin "-final") → escribe
// paneles/<cNN>-final.png listo para carrusel y para comic.mjs.
//
//   linea: { "pagina": "paneles/c01.png", "voz": "mateo", "pos": "tr",
//            "texto": "…" }
//   pos: tl | tr | bl | br  (esquina del globo; la cola apunta hacia
//   el centro del cuadro). narrador = letrero amarillo sin cola.
//
// Uso: node scripts/globos.mjs ep01-el-cuaderno [--overlay]
//   --overlay  en vez de cuadros compuestos, emite paneles/cNN-overlay.png
//              transparente 1080×1920 con los globos solos — el montaje
//              los superpone al clip animado como splash (capitulo.py).
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { iniciarMedia, paso, MARCA } from './lib-social.mjs';

const EP = process.argv[2];
if (!EP) { console.log('uso: node globos.mjs <episodio> [--overlay]'); process.exit(1); }
const OVERLAY = process.argv.includes('--overlay');
const DIR = `./social/comics/${EP}`;
const guion = JSON.parse(readFileSync(`${DIR}/guion.json`, 'utf8'));

const W = 1080, H = OVERLAY ? 1920 : 1350; // carrusel 4:5 · splash 9:16

const POS = {
	tl: { top: '4%', left: '4%' }, tr: { top: '4%', right: '4%' },
	bl: { bottom: '6%', left: '4%' }, br: { bottom: '6%', right: '4%' },
};
// cola de globo: "b80" = borde inferior (b|t|l|r) al 80% del ancho,
// "b80+18" agrega rotación en grados hacia el que habla.
const cola = (spec) => {
	const m = /^([btlr])(\d+)([+-]\d+)?$/.exec(spec ?? 'b50');
	const [, e, at, rot] = m;
	const a = `${at}%`, r = `transform:rotate(${rot ?? 0}deg); transform-origin:center`;
	if (e === 'b') return `left:${a}; bottom:-46px; ${r}`;
	if (e === 't') return `left:${a}; top:-46px; ${r} scaleY(-1)`;
	if (e === 'l') return `top:${a}; left:-46px; ${r} rotate(90deg)`;
	return `top:${a}; right:-46px; ${r} rotate(-90deg)`;
};

const COLA_DEF = { tl: 'b80+18', tr: 'b20-18', bl: 't80-18', br: 't20+18' };

const html = (pagina, globos) => `<!doctype html><html><head><meta charset="utf8"><style>
@font-face { font-family:'Outfit'; src:url('/media/scripts/fixtures/Outfit-Bold.ttf'); font-weight:700 }
* { margin:0; box-sizing:border-box }
body { width:${W}px; height:${H}px; overflow:hidden; position:relative; ${OVERLAY ? '' : 'background:#fff'} }
img.panel { width:100%; height:100%; object-fit:cover; display:block }
.globo { position:absolute; background:#fff; border:4px solid ${MARCA.ink};
	border-radius:34px 38px 34px 38px / 38px 34px 38px 34px;
	padding:22px 32px; font:700 36px/1.26 Outfit,sans-serif; color:${MARCA.ink};
	max-width:66%; box-shadow:0 6px 0 rgba(12,31,24,.14) }
.cola { position:absolute; width:0; height:0;
	border-left:22px solid transparent; border-right:22px solid transparent;
	border-top:52px solid ${MARCA.ink} }
.cola::after { content:''; position:absolute; left:-16px; top:-56px; width:0; height:0;
	border-left:16px solid transparent; border-right:16px solid transparent;
	border-top:44px solid #fff }
.narrador { position:absolute; background:#FFF7E0; border:4px solid ${MARCA.ink};
	padding:18px 26px; font:700 30px/1.3 Outfit,sans-serif; color:${MARCA.ink};
	max-width:70%; box-shadow:6px 6px 0 rgba(12,31,24,.18) }
</style></head><body>
${OVERLAY ? '' : `<img class="panel" src="/media/${DIR.slice(2)}/${pagina}">`}
${globos.map((g) => {
	const estilo = Object.entries(POS[g.pos] ?? POS.tl).map(([k, v]) => `${k}:${v}`).join(';');
	if (g.tipo === 'narrador') return `<div class="narrador" style="${estilo}">${g.texto}</div>`;
	return `<div class="globo" style="${estilo}">${g.texto}
		<span class="cola" style="${cola(g.cola ?? COLA_DEF[g.pos] ?? 'b50')}"></span></div>`;
}).join('')}
</body></html>`;

// agrupa globos por página fuente — en --overlay cada LÍNEA es su propio
// splash (overlay-NN.png) para que el globo entre/salga con su voz
const porPagina = new Map();
for (const [i, l] of guion.lineas.entries()) {
	if (!l.pos || !l.texto) continue;
	const src = OVERLAY ? `overlay-${String(i).padStart(2, '0')}.png#${l.pagina.replace('-final.png', '.png')}`
		: l.pagina.replace('-final.png', '.png');
	if (!porPagina.has(src)) porPagina.set(src, []);
	porPagina.get(src).push({ texto: l.globo ?? l.texto, pos: l.pos, cola: l.cola, tipo: l.voz === 'narrador' ? 'narrador' : 'globo' });
}

mkdirSync(`${DIR}/paneles`, { recursive: true });
const docs = new Map();
const media = await iniciarMedia(docs);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const [src, globos] of porPagina) {
	const [outRel, srcRel] = src.split('#');
	const realSrc = OVERLAY ? srcRel : src;
	if (!OVERLAY && !existsSync(`${DIR}/${realSrc}`)) { console.error(`falta ${DIR}/${realSrc}`); process.exit(1); }
	docs.set('/shot', html(realSrc, globos));
	const ctx = await browser.newContext({ viewport: { width: W, height: H } });
	const p = await ctx.newPage();
	await p.goto(`${media.url}/shot`, { waitUntil: 'networkidle' });
	await p.evaluate(() => document.fonts.ready);
	await paso(p, 200);
	const out = OVERLAY ? `${DIR}/paneles/${outRel}` : `${DIR}/${src.replace('.png', '-final.png')}`;
	await p.screenshot({ path: out, omitBackground: OVERLAY });
	await ctx.close();
	console.log(`${out.split('/').pop()} (${globos.length} globo${globos.length > 1 ? 's' : ''})`);
}
await browser.close(); media.srv.close();
console.log('listo — cuadros finales en', `${DIR}/paneles/`);
