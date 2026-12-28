# OPERACIÓN — marketing aleru para un solo operador

Guía de bolsillo para correr todo el marketing de aleru solo. Tiempos
realistas; nada depende de nadie más. Cuando el desarrollo retome, la
rutina diaria baja a ~15 min (la parrilla ya queda programada en
Metricool por adelantado).

---

## 1. Rutina diaria — 20-25 minutos

| Min | Qué | Dónde |
|-----|-----|-------|
| 0-5 | **Responder comentarios y DMs propios** — TODO comentario en <1h si es posible (el algoritmo premia respuesta rápida; un comentario sin respuesta mata el siguiente follow) | Metricool → Inbox |
| 5-20 | **Rotación de comentarios en cuentas ajenas** — la palanca real de seguidores a esta escala (ver §2) | IG/TikTok directo |
| 20-25 | **Verificar que el post del día salió** en las 4 redes; si TikTok quedó en notificación, publicar desde el aviso (2 toques) | Metricool → Planificación |

Si un día no da tiempo de nada más: **Inbox + comentarios ajenos**. El
post ya está programado solo.

## 2. La palanca de seguidores — comentarios prestados

**Opcional mientras la pauta corre** — los clientes entran por ads; el
orgánico hoy es credibilidad para quien revisa el perfil tras ver el
anuncio. Esta sección es para cuando quieras crecer la cuenta en serio.

A 0-500 seguidores NADIE te ve — los posts solo los encuentra quien ya
te sigue. La gente llega cuando te ve en audiencias ajenas. Regla:
**70% participación / 30% publicación**.

- **Watchlist (10-15 cuentas VE)**: creadores de "emprendimiento
  Venezuela", finanzas para comercios, bodegas/restaurantes con
  presencia, cuentas de tasa del dólar/BCV, sistemas POS competidores.
  Criterio: algo más grandes que tú (no gigantes — ahí te pierdes)
  y que respondan comentarios.
- **Campanita ON** en los 10 principales → comenta **temprano** (las
  primeras 1-2h del post es cuando más se te ve).
- **Comentario útil, jamás genérico**: un dato, una contraexperiencia,
  un número. "Buen post" = cero. Ejemplos buenos: "el IGTF lo suman
  mal la mitad de las cajas que he visto" / "90h al mes se van en
  cuadre manual, lo medimos".
- **1 comentario bueno en post caliente ≈ 50-200 visitas a tu perfil**
  — ahí la bio (§4) convierte o pierde.
- Los comentarios que recibas son también **research gratis**: si una
  objeción se repite ("¿y sin internet?", "¿cuánto cuesta?"), es tema
  para la próxima pieza.

## 3. Parrilla / publicación — Devin la programa via MCP

- **Separación por canal (28-dic):** el contenido ya no va igual a
  todas las redes. Cada día hay **dos publicaciones**:
  - `18:00` → **IG + FB + Threads** (un solo post multi-red, asset
    de `ig-fb/`)
  - `12:00` → **TikTok solo** (asset de `tiktok-meta/` — reel
    avatar) + **historia animada** (solo IG + FB, type STORY, mp4) —
    misma hora, redes distintas
  - Slots de 10am (flyer/documento o reel) también solo IG+FB+Threads.
  En `calendario.json` cada slot puede llevar `redes` (defecto
  `facebook,instagram,threads`); el slot de TikTok lleva
  `redes:["tiktok"]` y fecha a las 12:00.
- **Formatos por canal — qué es cada pieza (27-dic):**
  - **Flyer/documento** (`ig-fb/flyers/*.jpg`, 1080×1350): póster
    corporativo oscuro — `documentoHTML` en `lib-social.mjs`. Ink
    profundo + brillo esmeralda, kicker de serie + folio
    `DOCUMENTO N°`, titular bone con acento subrayado, contenido en
    `filas` (planilla/ledger, la fila `**` = total en esmeralda),
    `items` (expediente numerado), `stat` (dato gigante) o `shot`
    (captura en marco browser FIG). `fondo` = foto de
    `social/escenas/` detrás con velo de ink. Píldora
    `aleruapp.com` al pie. Referencia visual: Saint/Odoo.
  - **Historia animada** (`ig-fb/historias/*.mp4`, 1080×1920, ~6s):
    el mismo documento grabado con Playwright `recordVideo`
    (`anim:true` — entradas CSS escalonadas) + música de fondo
    (`social/audio/`, ~20%). Sin voz.
  - **Reel documento** (`ig-fb/reels/*.mp4`, 1080×1920): documento
    animado **sincronizado con la narración** — edge-tts
    `es-VE-SebastianNeural` genera el guion + SRT; el SRT (por
    frases) se interpola por palabra y cada fila/item entra cuando
    la voz la nombra (`anclas` palabra→elemento en el script, param
    `sync` de `documentoHTML`). Zoom lento continuo + barrido de
    brillo por las filas entre beats — jamás frame muerto.
    Música ~20% + voz + cierre "aleru, tu negocio en orden".
  - **Reel avatar** (`tiktok-meta/*.mp4`): intro-contexto hablado
    (estudio/mostrador/cocina/vitrina → toma la pantalla → boot) +
    contenido `-voz` + cierre-contexto + end-card. **Exclusivo de
    TikTok + Meta Ads** — en IG orgánico no entra (ver decisión de
    canal abajo).
- **Decisión de canal (27-dic):** TikTok + pauta Meta = avatar;
  IG/FB orgánico = documento (flyers + historias animadas + reels
  documento) + cómics. El avatar aparece en IG solo vía pauta —
  el feed orgánico mantiene la identidad seria.
- **Cómo se arma el reel avatar:** `node scripts/avatar-wrap.mjs
  <slug|todos>` lee `social/fuentes/<slug>-voz.mp4` →
  `tiktok-meta/<slug>.mp4` = portada animada + intro-full del
  contexto (mapa slug→contexto en el script) + contenido (cola
  recortada con freezedetect) + cierre-full del contexto + end-card.
  Audio: cada pista se fuerza a la duración de su video
  (`apad`+`atrim`) — el encoder recorta silencios finales y eso
  desfasaba el cierre. Portadas con `avatar-portadas.mjs` (salta
  el 1er segundo en blanco del recordVideo → frame 0 = miniatura).
  Voz de todo: `es-VE-SebastianNeural` (Paola solo vía `--voz`
  puntual). Para piezas envueltas: `voz.mjs --sin-cierre` (el
  "aleru, tu negocio en orden" lo canta el cierre del avatar).
- **La parrilla la programa Devin, no tú.** Metricool tiene servidor
  MCP (`ai.metricool.com/mcp`) gratis en cualquier plan — ya está
  conectado a Devin CLI (OAuth en `~/AppData/Roaming/devin/mcp_config.json`,
  server `metricool`). Pedir: **"programa la parrilla pendiente"** y
  Devin corre `node scripts/programar.mjs` → lee
  `social/programacion.json` (payloads listos) → los crea con
  `createScheduledPost` → `node scripts/programar.mjs --commit` marca
  los slots como `programado` en `calendario.json`. Cero trabajo manual.
- **Detalles técnicos ya resueltos:** `blogId=9184522`, timezone
  `America/Caracas`, TikTok exige `tiktokData.title` (primera línea
  del copy), historias = solo FB+IG type STORY, reels = REEL en
  FB/IG + POST con video en Threads; el post de TikTok va aparte
  (slot propio 12:00, `providers:[{network:'tiktok'}]`).
- **Flujo completo de una pieza nueva:** pedir a Devin "agrega pieza X
  al calendario para el día N" → genera flyer/reel/copy + agrega el
  slot a `calendario.json` (`estado:"pendiente"`) + `programar.mjs` +
  commit + push a GitHub + programa en Metricool + `--commit`.
  Una instrucción basta.
- **El calendario es datos, no docs:** `social/calendario.json` es la
  fuente de verdad (estados: `pendiente`/`programado`/`publicado`).
  `social/programacion.json` es el artefacto generado — nunca editarlo
  a mano, se pisa al regenerar. Los copys viven en el objeto `COPYS`
  de `scripts/copys.mjs` (ya no hay `copy/*.txt`).
- **Ojo:** los assets deben estar **pusheados a GitHub** antes de
  programar (Metricool los jala por URL pública).
- **Regla de links:** jamás URL en posts orgánicos (límite Meta 8/mes).
  El CTA es "link en la bio" → SmartLink `t.mtrbio.com/aleruapp`
  (Pruébalo gratis → demo → planes → web). Los ads SÍ llevan URL.
- **CTA "Comenta PALABRA" (23-dic, aprendido de Alegra/Gálac):** los
  posts de conversación cierran con "Comenta FIADO/DEMO y te enviamos
  X por DM". A nuestra escala se responde a mano (2 min) — cada
  comentario es señal de engagement + conversación abierta con un
  prospecto real. Rotar con los CTAs de engagement (guarda/manda/
  síguenos) — no todo post lo lleva.

### Análisis de competidores (23-dic — agregados en Metricool)

Bloque `Competidores` de Analítica con: `alegraweb` (54K, referencia
LatAm) · `treinta.co` (crece 100% por embajadores/creadores, no por
contenido propio) · `saintve` (18K, orgánico casi muerto) ·
`galacsoftware` (41K, utilidad normativa VE) · `rivtarapp` (117
seguidores, **el más parecido a nosotros**: ~30 piezas/mes, listas
numeradas + demo con datos — valida la estrategia de volumen).
En FB: mismos + `Treinta Latam` (46K). TikTok/Threads no tienen
análisis de competidores — revisión manual.

Lo que les rinde (datos MCP, últimos 30 días):
1. **Utilidad normativa VE** — top de Gálac (163 likes, eng 0.40):
   "qué cambia con SENIAT/SIGEL/feriados". Aleru está mejor
   posicionado que nadie: somos el producto que implementa la norma
   (IGTF, imprenta digital, tasa BCV).
2. **"Comenta PALABRA"** — CTA dominante de Alegra/Gálac.
3. **Humor/personaje** — Alegra humaniza (Betty la Fea, Wrapped
   contable). Nuestro personaje recurrente: **el cuaderno** →
   ampliado a **Mateo y Valeria** (ver "Cómic" abajo).
4. **Series por capítulos** ("Cierre a la Fija" ep. 1-2-3) —
   retención. Nuestra versión: "Cuentas claras" 3 capítulos/mes.

**Mezcla de pilares (25-dic, con founder-led):** ~30% utilidad
normativa/VE · 25% producto-demo · 15% **founder-led** (build in
public — ver §3.1) · 15% humor/personaje (cómic) · 15%
series/comparativos/lead-magnet.

### 3.1 Founder-led — la marca con cara (nuevo pilar, 25-dic)

El fundador documenta el producto en primera persona — nadie del rubro
POS en Venezuela lo hace; es el diferenciador que no se puede copiar.

- **Cadencia:** 1-2 piezas/semana (slot de 10am). Voz: Alejandro en
  primera persona, sin corporativo, tú al comerciante.
- **Qué se publica:** lo construido esta semana (screenshot real del
  código/UI en progreso o la feature viva), decisiones de producto y
  su porqué, bugs/hallazgos honestos, números reales cuando haya
  ("la demo tuvo X registros"). Aciertos Y tropiezos — la
  vulnerabilidad es lo que construye afinidad.
- **Producción:** captura real de pantalla como fondo/asset +
  copy personal en `copys.mjs` (piezas `dev-*`). Nada de stock ni
  mockups — si no es real, no entra.
- **Jamás:** promesas de roadmap con fecha, números inflados,
  lenguaje de marca ("estamos emocionados de anunciar…").
- Bonus: las mismas piezas sirven para LinkedIn cuando se abra.

### Formato cómic — "Mateo y Valeria" (25-dic)

**Runbook de producción paso a paso: `social/comics/COMO-PRODUCIR.md`**

Las historias del comerciante venezolano se cuentan por **capítulos
de cómic** — video narrado por viñetas, NO serie animada. El formato
de video con personajes IA hablando quedó **descartado (25-dic)**:
desfase de labios/roles imposible de controlar a este presupuesto —
no reintentar generadores de video con diálogo para la marca.

- **Canon LA ESQUINA:** Mateo (bodega), Valeria (restaurante El
  Fogón), Doña Carmen (farmacia, escéptica), Don Ramón (ferretería,
  rival cómico), Yeison (cajero joven), Chamo Carlos (el fiado
  eterno). El Cuaderno de fiados es el gag recurrente.
- **Guion OBLIGATORIO primero:** `social/comics/epNN-slug/guion.json`
  ```json
  { "titulo": "...", "lineas": [
    { "pagina": "paneles/c01-final.png", "voz": "mateo",
      "emocion": "preocupado", "rect": [0.4,0,0.42,0.48],
      "texto": "…", "globo": "texto del bocadillo",
      "pos": "tl", "cola": "abajo-izq" } ] }
  ```
  El guion se escribe ANTES de generar los cuadros — define cuántos
  hacen falta y qué dice cada globo. Campos: `texto` = lo que dice la
  voz · `globo` = lo que se lee (opcional, defecto = texto) · `pos` =
  esquina del splash (tl/tr/bl/br) · `cola` = dirección hacia quién
  habla · `rect` = viñeta que habla (para el modo página de comic.mjs)
  · `captura` = PNG real del producto (opcional — ver abajo).
  Voces válidas: las claves de `VOCES` en `voces.mjs`/`comic.mjs`.
- **Arte — fal `nano-banana-3/edit`** con las fichas de
  `social/comics/assets/` como `image_urls` (estilo 3D sellado en
  BIBLIA.md — el system prompt completo va en cada prompt). Dos sets
  por capítulo, **siempre SIN texto ni globos** (el arte jamás lleva
  letras — los globos son overlay editable):
  - `paneles/cNN.png` — 4:5, para el carrusel
  - `paneles-v/cNN.png` — 9:16, para el video
- **Globos — `node scripts/globos.mjs epNN-slug`**: compone
  `cNN-final.png` (carrusel). `--overlay` → `paneles/overlay-NN.png`,
  splash transparente 1080×1920 **por línea** para el video.
- **Voces — `node scripts/voces.mjs epNN-slug`**: edge-tts es-VE por
  línea → `voces/vNN-<personaje>.mp3` + `v99-cierre.mp3`. **Regla:
  "aleru" se escribe normal — JAMÁS respell con guiones** (los lee
  como deletreo); solo nombres propios de personajes se respellan.
- **Video — `python scripts/capitulo.py epNN-slug`** (montaje gratis,
  ffmpeg local): por cada línea toma, en orden: `captura` del guion
  (zoompan + blur-pad de la UI real) → `clips/cNN.mp4` (i2v fal,
  opcional — upgrade cuando haya saldo) → `paneles-v/cNN.png` (Ken
  Burns gratis). Segmento por línea con su splash + voz, fades a ink,
  bug de marca, música de cama y tarjeta final + voz de cierre.
- **Mención del producto OBLIGATORIA por capítulo:** al menos un
  segmento con captura real de la suite (`flyers.mjs --solo` genera
  `social/fuentes/shots/suite-*.png` con fixtures — no hace falta
  backend) + el narrador o un personaje nombrando aleru. La captura
  se copia a `epNN/capturas/` y se referencia con `"captura"` en la
  línea del guion.
- **Carrusel:** los `paneles/cNN-final.png` salen como carrusel
  (`assets` en el slot) — dos piezas por capítulo con un solo arte.
- **Publicación:** el video va como reel al feed (NUNCA historia —
  >60s). Revisar cada episodio completo antes de programar.
- **Regla de verdad:** solo se cuenta lo que aleru hace HOY —
  cada capítulo se valida contra el estado real del producto.
- **Pauta:** formato candidato a creativo de Interacción — medir
  engagement orgánico antes de pautar.

**Mapa de capítulos (dolor → módulo aleru):** fiados→CxC ·
multi-moneda/dos calculadoras→tasas+equivalencias · cuadre a las
8pm→conciliación de jornada · el camión del proveedor→órdenes de
compra/CxP · vencidos en la farmacia→FEFO/lotes · papelitos de la
cocina→comandas/estaciones · "se fue el internet"→TPV offline ·
el pago por WhatsApp→link de cobro · "¿dónde está la plata?"→cuentas
bancarias/gastos · llegó el contador→fiscal/SENIAT · el cliente que
devuelve→devoluciones · el rival del Excel→humor/producto.

## 4. Perfil = landing (revisar 1 vez al mes)

- **Nombre visible:** `aleru | Punto de venta VE` (alimenta búsqueda IG)
- **Bio:** `Sistema de venta e inventario para comercios en Venezuela
  🇻🇪 Tips de caja, fiados y facturación` — qué es + para quién + por
  qué seguir
- **3 fijados:** gancho (`errores-cuadre`) · mejor reel del mes ·
  qué-es-aleru (`bienvenida`)
- **Grid:** ya es consistente por pipeline — no romper con posts
  improvisados fuera de estilo
- **Destacados:** 4-6 con portadas — Demo · Precios · Fiscal · Tips ·
  Opiniones

## 5. Pauta — revisión quincenal (30 min)

Una campaña, una audiencia, un mensaje. Con $5-7/día se compra
**información**, no volumen.

- **No tocar nada antes de 7 días** — cada cambio reinicia el
  aprendizaje y no sabes qué movió el resultado.
- **Métricas que importan:** CPC en tendencia · CTR ≥1% decente ·
  frecuencia 1-1.5 sano, >3 quemado (cambiar creativo) ·
  **registros reales en el backend** (el pixel de Meta mide mal en VE —
  no creerle ciegamente).
- **Escalar:** +20%/semana si gana. Jamás duplicar de golpe.
- **Test estático vs reels:** `aleru — Estático Test` corre hasta
  7-ene — comparar CPC y registros vs la campaña de reels al cerrar.
- **Crear pauta en Metricool Anuncios** (ya probado): objetivo
  Tráfico, URL `autogestion.aleruapp.com/registro`, descripción ≤90
  chars, presupuesto diario. Los copys `ads-*` traen bloque ANUNCIO.

## 6. Diseño / producción de piezas — cuando haya 1h

- Todo se genera con el pipeline (`scripts/`): flyers/historias/
  reels en estilo **documento** (`documentoHTML` en `lib-social.mjs`
  — ver "Formatos por canal" en §3), copys en `copys.mjs`. Marca:
  Esmeralda `#0E9F6E` + Ink `#0C1F18`, CTA píldora `aleruapp.com`.
  El estilo claro `flyerHTML` (`mockup|lista|dato|encuesta|pregunta`)
  queda en desuso para feed — solo lo usa lo que ya estaba hecho.
- **Reglas de formato que rinden:** una idea por pieza · gancho ≤3s ·
  texto grande legible en teléfono · el stat/promesa antes del detalle ·
  terminar en algo guardable/compartible.
- **Prioridad de formatos:** screen-tutorial del producto real >
  dato/autoridad > antes-después > flyer promesa. Los dato-* son el
  pilar de seguidores (saves), los reels de pauta son alcance.
- Pedir a Devin: "agrega la pieza X" = COPYS en copys.mjs + flyers.mjs
  + slot en `calendario.json` + `programar.mjs` + push + MCP + commit
  — una instrucción basta.

### Capa IA del pipeline (24-dic)

- **`voz.mjs` — narración es-VE obligatoria** (`edge-tts`, gratis):
  toma `social/fuentes/<slug>-reel.mp4` (fuente de reels-ads.mjs) →
  `…-voz.mp4` con narración neural + subtítulos quemados + música al
  15% — **y elimina el fuente mudo: ya no existen reels sin voz**.
  Voz: `es-VE-SebastianNeural` por defecto — la misma del avatar
  (Paola queda vía `--voz` para piezas puntuales). Guion del copy
  normalizado para TTS (Bs→bolívares, $→dólares, BCV→Banco Central de
  Venezuela) y cierre de marca "aleru, tu negocio en orden" como audio
  aparte al final — con `--sin-cierre` se omite (formato avatar: lo
  canta `cierre-full.mp4`). Reels cortos se extienden con tpad.
  `--solo`, `--voz`, `--rate` (def. -8%), `--sin-subs`, `--sin-cierre`.
- **`avatar-wrap.mjs` — el reel publicable:** toma
  `social/fuentes/<slug>-voz.mp4` → `tiktok-meta/<slug>.mp4` =
  **portada animada** (`tiktok-meta/portadas/<slug>.mp4`, si existe)
  + `intro-<ctx>-full` + contenido + `cierre-<ctx>-full` (mapa
  slug→{intro,cierre} en el script: estudio→pantalla,
  mostrador→camara, vitrina→tienda, cocina→cocinacierre). El corte
  de cola es `max(freeze visual, fin del audio)` — nunca trunca la
  narración. `--margen` ajusta el corte.
- **`avatar-portadas.mjs` — portada única por reel:** escena del dolor
  con el avatar (nano-banana-3/edit sobre `avatar-3d-uniforme.png`,
  base en `social/fuentes/portada-base-<slug>.png`, escenarios y
  títulos en el script) + marca + **título-problema** animado →
  `tiktok-meta/portadas/<slug>.mp4` (2.4s) + `.png`. `--solo`,
  `--forzar`, `--solo-video` (rehace el clip sin volver a llamar a
  fal). **Reel nuevo ⇒ correr primero
  `avatar-portadas.mjs --solo <slug>`.**
- **`escenas.mjs` — fondos fotorrealistas con fal.ai** (Flux Schnell,
  ~$0.003/imagen): key en `.env` (`FAL_KEY`, gitignored). Genera
  escenas de bodega/mostrador VE reales que `documentoHTML` usa como
  `fondo` (foto detrás del documento con velo de ink). **Bloqueado: la cuenta fal tiene saldo $0 — recargar en
  fal.ai/dashboard/billing (~$5 ≈ 1.600 escenas).**
- **Carruseles:** el slot del calendario lleva `assets` (array de
  .png) en vez de `asset` → `programar.mjs` emite `media[]` con N
  urls y Metricool lo publica como carrusel IG/FB (formato top de
  Gálac para contenido normativo).

## 7. Qué NO hacer (atajos documentados)

- No programar el mismo día — batch semanal.
- No tocar campañas dentro de 7 días.
- No poner URLs en posts orgánicos.
- No comprar herramientas: Metricool Starter cubre scheduling +
  analítica + SmartLink + **análisis de hasta 100 competidores** +
  ads + inbox. Umami cubre web. El registro propio cubre conversiones.
- No perseguir YouTube/LinkedIn/X/Pinterest hasta tener motivo.
- No responder con "gracias 🙏" a comentarios de nicho — siempre
  sumar algo.
