// Calendario de publicación diaria — 1 post/día por red, una pieza por día
// rotada (producto → editorial → fiscal → producto…) para feed variado.
// Uso: node calendario.mjs [--desde 2025-12-15]
// Salida: social/CALENDARIO.md
import { existsSync, readdirSync, writeFileSync } from 'node:fs';

const OUT = './social';
const REELS = new Set(
	existsSync(`${OUT}/reels`) ? readdirSync(`${OUT}/reels`).filter((f) => f.endsWith('.mp4')).map((f) => f.replace('-reel.mp4', '')) : []
);

// rotación del ciclo — alterna producto/editorial/fiscal para variedad;
// los días con reel publican el video en IG+FB (más alcance que el flyer)
const ROTACION = [
	'navidad-orden',  // editorial — estacional, abre diciembre
	'venta-rapida',   // reel — apertura fuerte
	'cuaderno-fiados',// editorial — el dolor #1
	'fiados',         // reel — la solución al editorial anterior
	'senales-sistema',// editorial
	'factura-fiscal', // reel
	'providencia-93', // fiscal editorial
	'cobro-mixto',    // reel
	'precios-mente',  // editorial dato
	'link-cobro',     // reel
	'errores-cuadre', // editorial
	'comanda-cocina', // reel
	'factura-digital',// fiscal
	'cuentas-abiertas',// reel
	'tres-monedas',   // dato
	'precio-abierto', // reel
	'seniat-2026',    // fiscal dato
	'proveedores',    // reel
	'checklist-pos',  // editorial
	'venta-offline',  // reel
	'tasa-bcv',       // reel
	'comandas-papel', // editorial
	'dashboard',      // reel
	'dueño-tiempo',   // dato
	'sin-internet',   // dato
	'emprende-legal', // editorial
	'imprenta-duda',  // fiscal
	'cuadre-caja',    // flyer (reel retirado)
	'hub-bolsillo',   // flyer (reel retirado)
	'comparativa-planes', // conversión
	'planes'          // cierre del ciclo con CTA
];

// un solo formato por pieza — el mismo PNG sirve las tres redes
const asset = (n) => (REELS.has(n) ? `reels/${n}-reel.mp4` : `flyers/flyer-${n}.png`);

const i = process.argv.indexOf('--desde');
const desde = i >= 0 ? new Date(`${process.argv[i + 1]}T12:00:00`) : null;
const fmtFecha = (d) =>
	d.toLocaleDateString('es-VE', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');

const lineas = [
	'# CALENDARIO DE PUBLICACIÓN — aleru',
	'',
	'**Regla:** 1 post/día por red — la misma pieza, un solo formato.',
	'Horarios sugeridos Venezuela — **IG/FB 6–8 pm** · **LinkedIn 8–10 am**.',
	'El copy listo para pegar está en `copy/<pieza>.txt` (sección por red).',
	'',
	'| Día | Pieza | Instagram | Facebook | LinkedIn | Copy |',
	'|-----|-------|-----------|----------|----------|------|'
];

ROTACION.forEach((nombre, ix) => {
	const dia = desde ? fmtFecha(new Date(desde.getTime() + ix * 86400000)) : `Día ${ix + 1}`;
	lineas.push(`| ${dia} | ${nombre} | ${asset(nombre)} | ${asset(nombre)} | ${asset(nombre)} | copy/${nombre}.txt |`);
});

lineas.push(
	'',
	'## Notas de operación',
	'',
	'- **Reels** (IG+FB): días con `reels/*.mp4` — súbelo como Reel, no como',
	'  video del feed. En IG agrega el mismo copy; en FB el texto corto.',
	'- **Un solo formato**: `flyer-*.png` 1080×1350 — el mismo archivo se',
	'  publica en IG, FB y LinkedIn sin variantes.',
	'- **Historias destacadas** (perfil/`historia-*.png`): súbelas una vez',
	'  como stories y fíjalas — producto, precios, fiscal, portal, atención.',
	'- Al terminar el ciclo (19 días) repite con los formatos alternos y',
	'  regenera piezas nuevas — el contenido no caduca.',
	''
);

writeFileSync(`${OUT}/CALENDARIO.md`, lineas.join('\n'));
console.log(`calendario → ${OUT}/CALENDARIO.md (${ROTACION.length} días${desde ? ` desde ${fmtFecha(desde)}` : ''})`);
