# Cómo producir un capítulo de LA ESQUINA

Runbook completo — el cap 1 (`ep01-el-cuaderno`) es la referencia.
Todo corre desde `marketing/` salvo que se indique.

## 0. Prerequisitos

- `marketing/.env` con `FAL_KEY` (solo se usa fal para el **arte** —
  voces y montaje son gratis/locales)
- ffmpeg en `scripts/tools/ffmpeg/` · playwright-core · edge-tts
  (ya instalados — los usan `voces.mjs`, `globos.mjs`, `capitulo.py`)
- Para la captura real del producto: suite local en `:38410`
  (`cd aleru/frontend/suite && npm run dev -- --port 38410`) — la api
  se intercepta con fixtures, **no hace falta el backend**

## 1. Elegir capítulo

- Canon completo: `social/comics/BIBLIA.md` (personajes, mundo, reglas,
  system prompt de estilo **congelado** — copiarlo verbatim)
- Mapa de los 12 capítulos (dolor → módulo): `social/comics/capitulos.md`
- Personajes disponibles en `assets/personajes/` (mateo, valeria,
  carmen, ramon, yeison, carlos) + escenarios en `assets/escenarios/`

## 2. Escribir el guion (OBLIGATORIO primero, dos archivos)

**a)** `guiones/epNN-slug.md` — historia cuadro por cuadro (ver
`guiones/ep01-el-cuaderno.md` de ejemplo).

**b)** `epNN-slug/guion.json` — el archivo que lo maneja TODO:

```json
{ "titulo": "…", "lineas": [
  { "pagina": "paneles/c01-final.png", "voz": "narrador",
    "emocion": "neutral", "rect": [0,0,1,1],
    "texto": "lo que dice la voz en off",
    "globo": "lo que se lee en pantalla (defecto = texto)",
    "pos": "tl", "cola": "b80+18" },

  { "pagina": "paneles/c09-final.png", "voz": "narrador",
    "captura": "capturas/c09-real.png",
    "texto": "En aleru: pagó el martes…", "pos": "tl" }
] }
```

- `voz`: claves de `VOCES` en `scripts/voces.mjs`
  (narrador, mateo, carlos, yeison, valeria, carmen, ramon)
- `pos`: esquina del splash `tl|tr|bl|br` · `cola`: dirección de la
  cola del globo hacia quién habla (`b80+18` = abajo 80% +18°)
- `captura`: campo opcional — esa línea muestra un PNG real del
  producto en vez de un cuadro (ver paso 6)
- `rect`: viñeta que habla, normalizado [x,y,w,h] — solo lo usa el
  modo antiguo `comic.mjs`; para `capitulo.py` puede quedar [0,0,1,1]

**REGLA DURA:** escribir `aleru` NORMAL — jamás respell con guiones
(`a-lé-ru` lo deletrea el TTS). Nombres de personajes sí se respellan
si el TTS los destroza (`Maté-o`, `Gefe` por Jefe).

## 3. Generar los cuadros en fal (SIN texto ni globos)

Endpoint: `google/nano-banana-3/edit` vía `submit_jobs` del MCP fal.
- `resolution`: `2K`
- `aspect_ratio`: `9:16` → `paneles-v/cNN.png` (para el video)
  y `4:5` → `paneles/cNN.png` (para el carrusel — opcional si solo
  va video)
- `image_urls`: las fichas de personajes/escenario que aparecen en el
  cuadro — acepta **data URI base64** del PNG local o la URL fal.media
  (guardar las URLs de los assets cuando se generen para reusarlas)
- `prompt`: system prompt de estilo de BIBLIA.md + descripción del
  cuadro. **ABSOLUTAMENTE NADA de texto/globos/letras** — los globos
  son overlay (paso 5)

Trucos aprendidos:
- "tearing/ripping", "scratching head", "conspiratorial" disparan el
  content filter → reformular neutro ("writing on a small piece of
  paper", "thinking pose") y reenviar solo ese cuadro
- ~$0.07-0.10 por cuadro 2K — un capítulo de 12 ≈ $1 de arte

## 4. Voces — gratis, local

```
node scripts/voces.mjs epNN-slug
```
→ `voces/vNN-<personaje>.mp3` por línea + `v99-cierre.mp3`.
Escuchar todas antes de montar — reescribir respells en `guion.json`
y borrar el mp3 para regenerar solo esa línea.

## 5. Globos (dos salidas, mismo comando)

```
node scripts/globos.mjs epNN-slug            # carrusel: paneles/cNN-final.png
node scripts/globos.mjs epNN-slug --overlay  # video: paneles/overlay-NN.png
```

El modo `--overlay` emite PNG **transparente** 1080×1920 por línea —
el splash que entra/sale con su voz en el video. No necesita el cuadro
fuente; el modo carrusel sí (`paneles/cNN.png`).

## 6. Captura real del producto (OBLIGATORIA por capítulo)

Cada capítulo muestra aleru de verdad al menos una vez:

1. Levantar la suite local (`:38410`, sin backend — fixtures)
2. `node scripts/flyers.mjs --solo <pieza>` → PNG real en
   `social/temp/shots/suite-*.png` (ver `SHOT_DEFS` en flyers.mjs
   para las pantallas disponibles)
3. Copiar a `epNN-slug/capturas/cNN-real.png` y poner
   `"captura": "capturas/cNN-real.png"` en la línea del guion
4. La narración de esa línea (o la anterior) **nombra aleru**

## 7. Montaje — gratis, local

```
python scripts/capitulo.py epNN-slug
```
→ `epNN-slug/epNN-slug-capitulo.mp4` (1080×1920, ~60-90s).

Por cada línea elige en orden:
1. `captura` del guion → zoompan + blur-pad de la UI real
2. `clips/cNN.mp4` → clip i2v si existe (fal minimax/h3-max-turbo,
   ~$0.20/5s — **opcional**, upgrade cuando haya saldo)
3. `paneles-v/cNN.png` → Ken Burns zoompan gratis (default)

Más: fades a ink entre líneas, bug de marca arriba-derecha, música de
cama `social/audio/curiosity.mp3`, tarjeta final + `v99-cierre.mp3`.
Los segmentos se cachean en `social/temp/capitulo/<ep>/segNN.mp4` —
borrar solo el seg afectado para re-renderizar una línea.

## 8. QC antes de programar

- [ ] El video completo visto de punta a punta
- [ ] "aleru" se escucha como palabra (no deletreada)
- [ ] Cada splash entra con su voz y la cola apunta a quien habla
- [ ] La captura real se ve legible + mención de aleru presente
- [ ] Nombres de personajes no suenan destrozados

## 9. Publicar

1. Copy: agregar `'comic-<slug>'` en `COPYS` de `scripts/copys.mjs`
2. Slot en `social/calendario.json`:
   `{ fecha, pieza:'comic-<slug>', asset:'comics/epNN-slug/epNN-slug-capitulo.mp4',
      copy:'comic-<slug>', historia:null, estado:'pendiente' }`
3. Commit + push a `main` — el asset debe estar en GitHub raw
   (Metricool lo descarga desde ahí)
4. `node scripts/programar.mjs` → payload en `social/programacion.json`
5. `createScheduledPost` (MCP metricool, blogId `9184522`) con
   `date` ISO con offset (`-04:00`) — el reel va a las 4 redes
6. `node scripts/programar.mjs --commit` → marca el slot programado

## Costos del capítulo

| Pieza | Costo |
|---|---|
| Arte fal (~12 cuadros 2K ×2 sets) | ~$1-2 |
| Voces + globos + montaje | **$0** |
| Clips i2v (opcional, ~11×$0.20) | ~$2.2 |
| **Total mínimo** | **~$1-2 por capítulo** |
