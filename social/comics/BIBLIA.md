# BIBLIA — LA ESQUINA (cómic de aleru)

Canon del universo de los cómics. Toda pieza (cuadro, guion, carrusel o
video narrado) sale de aquí. Si contradice esta biblia, se corrige la
pieza — no la biblia.

## Premisa

Una cuadra venezolana con 4 negocios, cada uno peleando su caos diario —
y el orden contagiándose local por local. **aleru nunca es anuncio**: es
lo que usan para ganarle al caos. El producto se VE en uso, no se explica.

## Elenco

| Personaje | Rol | Conflicto recurrente | Ficha visual (3D) |
|---|---|---|---|
| **Mateo** | Dueño de la bodega LA ESQUINA — protagonista | Caos adorable, apego al cuaderno | Hombre robusto ~45, camisa cuadrillé roja/azul sobre franela blanca, libreta marrón maltratada |
| **Valeria** | Dueña del restaurante El Fogón | Comandas en papelitos voladores | Mujer ~35, cola de caballo, camisa salmón/rosada, delantal |
| **Doña Carmen** | Dueña de la farmacia — la escéptica | "Yo no entiendo esas cosas" — la última en ceder y la que más gana | Señora ~60, lentes, blusa floreada/rosada, tono maternal |
| **Don Ramón** | Dueño de la ferretería — rival cómico | Presume su Excel "del sobrino" mientras se tranca | Señor ~60, delgado, camisa clara, gesto de sabiondo |
| **Yeison** | Cajero joven de Mateo | Opera la app sin saber que es "un sistema" | Chamo ~22, flaco, franela y jeans |
| **Chamo Carlos** | El fiado eterno | "Esta semana te pago" — debe desde marzo | Joven ~25, gorra negra al revés, franela salmón, malta en mano |
| **El Cuaderno** | Gag-antagonista simbólico | Pierde páginas capítulo a capítulo hasta "jubilarse" | Libreta marrón rayada, páginas sueltas, tachones |

## Mundo

La calle tiene los 4 locales seguidos: **LA ESQUINA** (bodega de Mateo),
**EL FOGÓN** (restaurante de Valeria), la **farmacia** de Carmen y la
**ferretería** de Ramón, con el carrito de perros calientes, la moto y
los cables cruzados de toda calle venezolana. Las historias cruzan
locales: lo que Mateo resuelve con aleru, Valeria lo ve y lo quiere.

## Reglas duras

1. **Dolor visto, nunca narrado** — el problema se muestra en acción
   (la fila que espera, el papelito que se pierde), no en globos de
   exposición.
2. **aleru aparece en uso** — la pantalla se ve funcionando (saldo
   vivo, cuadre, carrito); jamás un personaje diciendo "este sistema
   es maravilloso".
3. **Solo lo que el producto hace HOY** — cada capítulo se valida
   contra el estado real (ver `aleru/AGENTS.md` fases completas).
4. **Cierre con gag + moraleja de caja narrada** — el narrador cierra
   con una línea de una sola frase.
5. **Venezuela real** — Bs/$/€, tasa BCV, punto de venta, fiado,
   malta, perro caliente, "chamo", "vale". Nada genérico.

## Producción — pipeline sellado

**Formato: cuadros estáticos 3D + globos por código.** El video con
personajes IA hablando quedó descartado (25-dic) — no reintentar.

1. **Guion cuadro-por-cuadro** en `guiones/epNN-slug.md` — OBLIGATORIO
   primero: define cada cuadro (escena, personajes, acción, globos).
2. **Cuadros** — `google/nano-banana-3/edit` (~$0.07 c/u): prompt =
   system prompt de estilo + referencia(s) de `assets/personajes/` +
   `assets/escenarios/` + descripción del cuadro. **Sin texto en la
   imagen** (la IA mete typos) — los globos se dibujan por código.
   Salida: `epNN-slug/paneles/cNN.png` (1080×1350, 4:5 — sirve para
   carrusel y para video).
3. **Globos** — capa SVG/HTML por código sobre el cuadro (posición
   indicada en el guion) — texto editable, cero typos.
4. **Carrusel** — los cuadros con globos salen como `assets[]`.
5. **Video narrado** — `node scripts/comic.mjs epNN-slug` lee
   `epNN-slug/guion.json` (edge-tts es-VE, pan/zoom por viñeta,
   gratis — ver OPERACION.md §3).

### System prompt de estilo (CONGELADO — usar verbatim)

```
You are the art director of 'LA ESQUINA', a 3D animated series set in
Venezuela. STRICT STYLE: stylized 3D CGI animation look —
Pixar/illumination-quality render, soft subsurface skin, rounded
appealing character proportions, slightly exaggerated expressive
faces, warm saturated lighting, gentle depth of field on backgrounds,
clean stylized materials (not photoreal). Consistent warm Latin
American palette. Comic panel composition, no text, no speech bubbles,
no lettering anywhere in the image.
```

### Assets base (referencia obligatoria por generación)

- `assets/personajes/{mateo,valeria,carmen,ramon,yeison,carlos}.png`
- `assets/escenarios/{calle,bodega-interior}.png`

Si un personaje o escenario se regenera, se reemplaza el archivo y se
documenta aquí — nunca hay dos referencias del mismo personaje.
