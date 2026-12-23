# Sanea los PDFs de la imprenta usados como fixtures — los documentos
# de prueba salieron con datos reales (nombre, cédula, correo, dirección).
# Estrategia: localizar las PALABRAS exactas (get_text('words')), redactar
# solo la banda central del renglón (las bboxes de líneas vecinas se
# solapan — redactar el bbox completo se come caracteres ajenos) y luego
# insert_text con el dato ficticio en la línea base original.
# Uso: python redactar-fixtures.py
import os
import fitz

EMISOR_NOMBRE = 'Bodega La Esquina, C.A.'
EMISOR_RIF = 'J-30445566-7'
CLIENTE_NOMBRE = 'DISTRIBUIDORA EL FARO, C.A.'
CLIENTE_RIF = 'J-40123456-8'
CLIENTE_CORREO = 'compras@elfaro.com'
CLIENTE_DIRECCION = 'Av. Bolívar, Valencia'

# Cada regla: palabras exactas (en orden) + reemplazos por orden de
# aparición (arriba→abajo, izq→der: primero el emisor, luego el receptor).
REGLAS = [
    (('Alejandro', 'Jose', 'Ruiz', 'Ferrer'), [EMISOR_NOMBRE, CLIENTE_NOMBRE]),
    (('V-24955266-2',), [EMISOR_RIF]),
    (('V-249552662',), [CLIENTE_RIF]),
    (('ale230894@gmail.com',), [CLIENTE_CORREO]),
    (('Sector', 'Curva', 'de', 'Molina'), [CLIENTE_DIRECCION]),
]
REGLAS_NOTA = REGLAS + [
    (('Pruebas', 'con', 'impenta'), ['Ajuste por devolución']),
]

ARCHIVOS = {
    'fixtures/factura-fiscal-demo.pdf': REGLAS,
    'fixtures/nota-credito-demo.pdf': REGLAS_NOTA,
}


def ocurrencias(palabras, secuencia):
    """Rects unidos de cada corrida de palabras consecutivas en la misma línea."""
    hits = []
    n = len(secuencia)
    for i in range(len(palabras) - n + 1):
        run = palabras[i:i + n]
        if [w[4].lower() for w in run] != [s.lower() for s in secuencia]:
            continue
        if len({w[6] for w in run}) > 1:  # mismo renglón
            continue
        x0 = min(w[0] for w in run)
        y0 = min(w[1] for w in run)
        x1 = max(w[2] for w in run)
        y1 = max(w[3] for w in run)
        hits.append(fitz.Rect(x0, y0, x1, y1))
    hits.sort(key=lambda r: (r.y0, r.x0))
    return hits


def sanear(ruta, reglas):
    doc = fitz.open(ruta)
    total = 0
    for pagina in doc:
        palabras = pagina.get_text('words')
        inserciones = []
        for secuencia, reemplazos in reglas:
            hits = ocurrencias(palabras, secuencia)
            if len(hits) != len(reemplazos):
                raise SystemExit(f'{ruta}: "{' '.join(secuencia)}" → {len(hits)} ocurrencias, esperaba {len(reemplazos)}')
            for rect, texto in zip(hits, reemplazos):
                h = rect.height
                banda = fitz.Rect(rect.x0 - 0.4, rect.y0 + h * 0.33, rect.x1 + 0.4, rect.y1 - h * 0.33)
                pagina.add_redact_annot(banda, fill=(1, 1, 1), cross_out=False)
                inserciones.append((rect, texto))
                total += 1
        pagina.apply_redactions()
        for rect, texto in inserciones:
            h = rect.height
            fs = h * 0.52
            baseline = rect.y1 - h * 0.16
            pagina.insert_text(fitz.Point(rect.x0, baseline), texto,
                               fontname='helv', fontsize=fs, color=(0, 0, 0))
    temporal = ruta + '.saneado.pdf'
    doc.save(temporal, deflate=True)
    doc.close()
    os.replace(temporal, ruta)
    print(f'{ruta}: {total} campos saneados')


for archivo, reglas in ARCHIVOS.items():
    sanear(archivo, reglas)
