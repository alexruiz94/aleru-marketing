# ep01 — El Cuaderno (fiados → CxC / saldo vivo)

**Formato:** 12 cuadros 4:5 (1080×1350) + tarjeta de cierre por código.
**Referencias por cuadro:** escenario + personajes listados abajo
(`assets/personajes/*.png`, `assets/escenarios/*.png`).
**Regla:** los cuadros se generan SIN TEXTO — los globos y letreros se
componen por código encima.

## Cuadros

### C01 — La calle (establecedor)
- **Imagen:** la calle con los 4 locales, mañana, gente entrando a la bodega.
- **Refs:** escenarios/calle.png
- **Globo narrador (arriba):** "En la cuadra de siempre, la bodega de Mateo abre con el ritual de todos los días…"

### C02 — Hora pico
- **Imagen:** interior, Mateo tras el mostrador hojeando el Cuaderno frenético mientras una fila de 3-4 clientes espera con productos en mano.
- **Refs:** escenarios/bodega-interior.png + personajes/mateo.png
- **Globo Mateo:** "Denme un segundito, mi gente…"

### C03 — El Cuaderno (inserto)
- **Imagen:** primer plano del Cuaderno abierto sobre el mostrador: tachones, flechas, un papelito suelto cayéndose, manchón de café.
- **Refs:** escenarios/bodega-interior.png (para luz/paleta)
- **Globo narrador:** "El Cuaderno lleva la cuenta de todo el barrio. Más o menos."

### C04 — Entra el Chamo
- **Imagen:** Carlos entrando por la puerta, mano alzada saludando, malta en la otra mano; Mateo lo ve de reojo desde el mostrador.
- **Refs:** bodega-interior + carlos + mateo
- **Globo Carlos:** "¡Mateo, hermano! Anótamelo ahí — esta semana sí te pago."

### C05 — La evidencia
- **Imagen:** Mateo alzando el Cuaderno como prueba de juicio, cejas levantadas; Carlos de espaldas en primer plano (over-the-shoulder).
- **Refs:** bodega-interior + mateo + carlos
- **Globo Mateo:** "¿Completo? Aquí dice que debes cuarenta y siete…"

### C06 — La negación
- **Imagen:** Carlos con las dos manos al pecho en gesto defensivo, negando con la cabeza; mostrador entre ambos.
- **Refs:** bodega-interior + carlos
- **Globo Carlos:** "¡Pero si yo pagué el martes! Se lo di a la muchacha que estaba aquí, pregúntale."

### C07 — El vacío del papel
- **Imagen:** Mateo mirando el Cuaderno rascándose la cabeza; la página borrosa, sin datos útiles.
- **Refs:** bodega-interior + mateo
- **Globo Mateo:** "¿A cuál muchacha?…" 
- **Globo narrador (abajo):** "El Cuaderno no dice ni quién cobró, ni cuándo."

### C08 — El giro
- **Imagen:** Yeison aparece girando la pantalla del TPV hacia Mateo y Carlos, señalándola con confianza de chamo.
- **Refs:** bodega-interior + yeison (+ mateo/carlos de fondo si cabe)
- **Globo Yeison:** "Jefe, eso ya está aquí. Mire."

### C09 — La pantalla (inserto)
- **Imagen:** primer plano de la pantalla del TPV con una interfaz limpia y moderna (verde esmeralda): una fila de cliente, un pago, saldo. **Sin texto legible** — solo UI abstracta.
- **Refs:** bodega-interior
- **Globo narrador:** "Pagó el martes a las 4:12. Le quedan $8.20. Y dice quién cobró."

### C10 — El pago
- **Imagen:** Carlos entregando billetes sobre el mostrador, sonrisa derrotada y aliviada; Yeison cobrando en la pantalla.
- **Refs:** bodega-interior + carlos + yeison
- **Globo Carlos:** "Toma, pues. Al menos aquí sí llevan cuenta."

### C11 — La fila avanza
- **Imagen:** la fila ya atendida, clientes saliendo con bolsas; Mateo de lado mirando el Cuaderno pensativo, aún abierto.
- **Refs:** bodega-interior + mateo
- **Globo narrador:** "Esa noche, el Cuaderno perdió su primer round."

### C12 — El remate (noche)
- **Imagen:** bodega a media luz, Mateo arrancando una página del Cuaderno para anotar un teléfono; la página queda a medio salir, cómplice.
- **Refs:** bodega-interior + mateo
- **Globo Mateo:** "Igual todavía sirves pa' algo, vale…"

### C13 — Tarjeta de cierre (por código)
- Fondo ink, wordmark aleru + "tu negocio en orden" + pill aleruapp.com.

## Guion de voces (para `guion.json` — edge-tts)

| Cuadro | Voz | Emoción | Línea |
|--------|-----|---------|-------|
| C01 | narrador | calma | En la cuadra de siempre, la bodega de Mateo abre con el ritual de todos los días. |
| C02 | mateo | preocupado | Denme un segundito, mi gente… |
| C03 | narrador | seria | El Cuaderno lleva la cuenta de todo el barrio. Más o menos. |
| C04 | carlos | alegre | ¡Ma-té-o, hermano! Anótamelo ahí — esta semana sí te pago. |
| C05 | mateo | seria | ¿Completo? Aquí dice que debes cuarenta y siete… |
| C06 | carlos | sorpresa | ¡Pero si yo pagué el martes! Se lo di a la muchacha que estaba aquí, pregúntale. |
| C07 | mateo | preocupado | ¿A cuál muchacha?… |
| C07 | narrador | seria | El Cuaderno no dice ni quién cobró, ni cuándo. |
| C08 | yeison | calma | Gefe, eso ya está aquí. Mire. |
| C09 | narrador | calma | Pagó el martes a las cuatro y doce. Le quedan ocho con veinte. Y dice quién cobró. |
| C10 | carlos | alivio | Toma, pues. Al menos aquí sí llevan cuenta. |
| C11 | narrador | seria | Esa noche, el Cuaderno perdió su primer round. |
| C12 | mateo | susurro | Igual todavía sirves pa' algo, bale… |

**Respells edge-tts:** `Ma-té-o` (rompe el diptongo), `Gefe` (la J suena
inglesa), `bale` (vale venezolano). Voces: mateo/carlos/yeison =
SebastianNeural con pitch por personaje — se agregan en `comic.mjs`.
