# Reels ad-grade — pendientes por producir

Catálogo de ideas no producidas aún. El motor es `scripts/reels-ads.mjs`
(escenas: hook / sim / stat / flash / split / beats / checklist / jornada /
end). Los sims existentes: cobro, fiscal, cuadre, comanda, offline, tasa,
fiado, hub, dashboard, linkcobro, mesa, servicio, pedido, planes, cedula,
igtf, ticket, lote.

Copys: agregar entrada en `scripts/copys.mjs` (incluye bloque
`=== ANUNCIO (Ads Manager) ===` cuando tiene campo `ad`).

## Funciones de aleru sin reel aún

| Reel | Hook | Sim nueva a construir |
|---|---|---|
| `ads-devolucion` | "Una devolución no debería ser drama" | `sim-devolucion`: venta → devuelve → stock regresa + nota DEV- |
| `ads-alertas` | "El sistema te avisa antes de que pase" | `sim-alerta`: campana con badge → alertas de stock/cuadre/lotes |
| `ads-gastos` | "¿Dónde se fue la plata del día?" | `sim-gasto`: gasto registrado → impacto visible en la caja |
| `ads-instalacion` | "Tus datos, en TU servidor" | `sim-instancia`: instalación dedicada — diferenciador vs SaaS compartido |
| `ads-retenciones` | "Retenciones sin Excel" | `sim-retencion`: IVA/ISLR con constancia — nicho contadores |
| `ads-conciliacion` | "El supervisor concilia, no adivina" | `sim-conciliacion`: hallazgos → resueltos → cargos al cajero |
| `ads-terminales` | "El punto bancario también cuadra" | `sim-terminal`: lote de terminal → cerrado/liquidado |
| `ads-cxc` | "Las cuentas por cobrar, cobradas" | `sim-cxc`: CxC viva → recaudo desde el TPV |

## Formatos narrativos

| Reel | Concepto |
|---|---|
| `ads-pov` | "POV: cierras tu bodega y TODO CUADRÓ" — stat + end |
| `ads-faq` | 3 preguntas rápidas con check: ¿sin internet? ¿imprime? ¿factura fiscal? |
| `ads-speedrun` | Rapid-fire: 8 features en ~15s — "todo esto es UN plan" |
| `ads-competencia` | split 3-vías: Excel vs máquina fiscal vs un solo sistema (sin nombrar marcas) |
| `ads-dos-meses` | "2 meses regalo" — pago anual, variante corta de ads-planes |
| `ads-bolillo` | Escena nueva tipo "pregunta en pantalla → responde tú" (comentario-bait) |

## Por rubro (mismo guion, otro vocabulario e items)

| Reel | Adaptación |
|---|---|
| `ads-bodega` | cobro con harina/malta/café — "tu bodega, en orden" |
| `ads-farmacia` | lote + FEFO al frente — dolor #1 de farmacias |
| `ads-licoreria` | comandas + cobro rápido de fin de semana |
| `ads-ferreteria` | precio abierto + fiados de contratistas |
| `ads-ropa` | variantes/tallas en el catálogo |
| `ads-panaderia` | producción del día + merma |

## Estacional / coyuntura

| Reel | Cuándo |
|---|---|
| `ads-declaracion` | enero — cierre de año fiscal → libros listos (público: contadores) |
| `ads-regreso-clases` | septiembre — "papelería/temporada" |
| `ads-dia-madre` / `padre` | mayo/junio — picos de venta por fecha |
| `ads-black-friday` | noviembre — ofertas y control de promociones |

## Variantes orgánicas

Para publicación programada (no pauta): mismo guion pero tono más
cercano/comunitario — captions tipo pregunta para comentarios
("¿a quién más le ha pasado?"), sin CTA de demo tan directo.
Marcarlos como `*-org` para distinguirlos de los de pauta.

## Reglas de producción

- Reels: `cd assets && node scripts/reels-ads.mjs --solo <nombre>`
- Copys: `node scripts/copys.mjs --solo <nombre>` (admite lista con comas)
- Evitar: testimonios fabricados, nombrar competidores, claims de
  precios ajenos — Meta penaliza los dos primeros.
