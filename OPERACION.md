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

- **Cadencia fija:** 10am flyer o reel · 12pm historia (IG+FB) ·
  6pm reel (movido de 7pm el 23-dic — pico TikTok 18h según getBestTimeToPostByNetwork). Todas las redes en todos los slots (regla de la casa).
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
  FB/IG + POST con video en Threads/TikTok.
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

**Mezcla de pilares para febrero:** ~40% utilidad normativa/VE ·
30% producto-demo · 20% humor/personaje (cómic + cuaderno) · 10% series.

### Formato cómic — "Mateo y Valeria" MINISERIE (pipeline nuevo, 24-dic)

El formato sellado desde ep03-nochebuena es **miniserie animada**
(viñetas animadas por IA + voces con emoción), NO cámara sobre página
ni slideshow — eso quedó descartado por recortes y marca de agua.

- **Prerequisito:** crédito en fal.ai (i2v ~$0.40/clip 768p·5s +
  TTS ~$0.08/1000c — episodio de 12 clips ≈ **$5**). La clave ya está
  en el MCP de fal; verificar saldo antes de producir.
- **Arte — NotebookLM** (manual, no scriptable): mismo cuaderno,
  fuente aleruapp.com. Pedir **páginas verticales 9:16**; los globos
  y viñetas múltiples son inevitables (es cómic) — se resuelven
  recortando cada viñeta como PNG (`social/comics/epNN/paneles/`).
- **Animación — fal `minimax/h3-max/image-to-video`**: un clip de 5s
  por viñeta clave (~12 por episodio), prompt "animate this
  hand-drawn comic panel… preserve style and drawn text",
  `generate_audio:false`, 768P. Los PNG se suben al repo y se
  referencia la URL raw de GitHub (o `upload_file` con PUT firmada).
- **Voces — fal `elevenlabs/tts/eleven-v4`**: `language_code:"es"`,
  stability 0.3-0.4, **audio tags** `[panicked]/[joyful]/…`,
  "aleru" siempre como IPA `/aˈleɾu/`. Reparto sellado:
  **Brian=narrador · Will=Mateo · Laura=Valeria · Rachel=Carmen**.
  Ojo: revisar qué personaje dice cada globo — en ep03 una línea de
  Carmen salió narrada por error.
- **Montaje — `python scripts/miniserie.py`**: normaliza cada clip a
  1080×1920 (blur-pad), extiende el último frame si la voz es más
  larga, fade a ink entre cortes, bug avatar arriba-derecha, cama
  musical (navidad: `lets-all-dance-this-christmas`) y tarjeta final
  ink con wordmark **blanco** (`logo-wordmark-dark.png` — la otra
  variante es tinta, invisible) + pill `aleruapp.com`.
- **ep01/ep02 quedan descontinuados** en formato viejo — sus páginas
  PNG siguen en `social/comics/` para re-animarlos con este pipeline.
- **Publicación:** reel feed (75s cabe en reels/TikTok — NUNCA en
  historia, límite 60s). La versión carrusel opcional sigue vía
  `assets:[...]`.
- **Temas por episodio:** fiados, tasa BCV/multi-moneda, IGTF,
  comandas, cierre de caja, venta offline, especiales de temporada.
- **Pauta:** formato candidato a creativo de la campaña de
  Interacción — medir eng antes de pautarlo.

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

- Todo se genera con el pipeline (`assets/scripts/`): flyers estilo
  `mockup|lista|dato|encuesta|pregunta` en `flyers.mjs`, copys en
  `copys.mjs`, historias en `historias.mjs`. Marca: Esmeralda `#0E9F6E`
  + Ink `#0C1F18`, stat gigante para `dato`, CTA impreso `aleruapp.com`.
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
  toma `social/reels/<slug>-reel.mp4` (fuente de reels-ads.mjs) →
  `…-voz.mp4` con narración neural + subtítulos quemados + música al
  15% — **y elimina el fuente mudo: ya no existen reels sin voz**.
  Voz: `es-VE-PaolaNeural` por defecto (`--voz es-VE-SebastianNeural`
  para piezas puntuales). Guion del copy normalizado para TTS
  (Bs→bolívares, $→dólares, BCV→Banco Central de Venezuela) y cierre
  de marca "aleru, tu negocio en orden" como audio aparte al final —
  reels cortos se extienden con tpad para que nunca se corte.
  `--solo`, `--voz`, `--rate` (def. -8%), `--sin-subs`.
- **`animar.mjs` — flyer → video Ken Burns**: cualquier flyer 4:5 →
  mp4 9:16 de ~7s (flyer íntegro centrado sobre fondo difuso de sí
  mismo, zoom in/out alternado + pista rotada de `social/audio/`).
  Salida: `social/animados/<slug>-anim.mp4` — duplica el inventario
  de video sin diseñar nada. `--solo`, `--seg`, `--audio`.
- **`escenas.mjs` — fondos fotorrealistas con fal.ai** (Flux Schnell,
  ~$0.003/imagen): key en `.env` (`FAL_KEY`, gitignored). Genera
  escenas de bodega/mostrador VE reales que `flyerHTML` usa como
  `fondo`. **Bloqueado: la cuenta fal tiene saldo $0 — recargar en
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
