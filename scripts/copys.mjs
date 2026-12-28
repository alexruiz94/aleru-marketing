// copys.mjs — fuente de verdad de los copys de aleru (objeto COPYS).
//
// Ya NO genera social/copy/*.txt (23-dic): el pipeline es JSON→MCP y
// programar.mjs importa copyUniversal(slug) directo. Al correrlo como
// script (`node copys.mjs`) genera pautas/<campaña>/ — un archivo de
// config + un .txt por creativo con su bloque ANUNCIO, listo para
// crear la campaña a mano en Metricool Anuncios.
//
// COPY universal: ≤480 chars (cabido en Threads, el límite más bajo)
// + CTA de engagement rotativo. ANUNCIO: texto principal / título /
// descripción / CTA (ojo: descripción de Metricool solo acepta 90c).
import { mkdirSync, writeFileSync } from 'node:fs';

// tiers de hashtags por red — IG tolera y se beneficia del volumen,
// FB casi no los usa, LI los quiere profesionales y pocos
const IG_BASE = '#aleru #PuntoDeVenta #POS #SistemaParaNegocios #Venezuela #ComercioVenezuela #NegociosVenezuela #EmprendimientoVenezuela #PYME #Bodega';
const IG_FISCAL = '#FacturacionFiscal #SENIAT #FacturaDigital #ImprentaDigital #FiscalVenezuela #IVA';
const IG_EMPRENDE = '#EmprenderEnVenezuela #Emprendedor #TiendaOnline';
const IG_RESTA = '#Restaurantes #Cocina #Comandas #RestauranteVenezuela';
const FB_BASE = '#aleru #PuntoDeVenta #Venezuela';
const FB_FISCAL = '#FacturacionFiscal #Venezuela';
const LI_BASE = '#POS #RetailTech #Venezuela #SaaS';
const LI_FISCAL = '#FacturacionElectronica #SENIAT #Venezuela #RegTech';

const COPYS = {
	'venta-rapida': {
		ig: `¿Cuánto tarda una venta en tu negocio? ⏱️🤔\n\nEn aleru son 20 segundos:\n\n🛒 Catálogo al toque\n💵 Cobro en Bs, $ o €\n🧾 Factura emitida\n\nSin que el cajero espere. Sin que el cliente se impaciente.\n\n👉 Míralo funcionando en aleruapp.com/empezar\n\n¿Y en tu caja, cuánto tarda? Cuéntanos 👇`,
		fb: `¿Cuánto tarda una venta en tu negocio? ⏱️\n\nEn aleru: 20 segundos de catálogo a factura emitida 🧾 — con cobro multi-moneda incluido.\n\nMíralo funcionando: aleruapp.com/empezar`,
		li: `El tiempo en punto de venta es plata.\n\nEn aleru una venta completa — catálogo, pago multi-moneda y documento fiscal — toma ~20 segundos. Sin cambiar de sistema, sin anotar nada a mano.\n\nMira la demo en aleruapp.com/demo/demo`,
		tagsIg: `${IG_BASE} ${IG_EMPRENDE}`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'factura-fiscal': {
		ig: `Facturar legal en Venezuela sin comprar nada extra 📄✨\n\n✅ Número de control automático\n✅ Libros fiscales incluidos\n✅ Todo desde el mismo sistema donde vendes\n\nNada de máquinas fiscales viejas ni software aparte 🚫\n\n👉 Pruébalo gratis 7 días — sin tarjeta/facturacion-fiscal\n\nGuarda este post si estás por formalizar 💾`,
		fb: `Facturar legal en Venezuela sin hardware fiscal 📄\n\naleru emite documentos con número de control vía imprentas digitales autorizadas por el SENIAT ✅ libros de ventas incluidos.\n\naleruapp.com/facturacion-fiscal`,
		li: `La facturación fiscal venezolana ya no exige hardware dedicado.\n\nCon una imprenta digital autorizada por el SENIAT, aleru emite documentos fiscales con número de control directo desde el punto de venta — y genera los libros de compras y ventas.\n\nDetalle técnico: aleruapp.com/facturacion-fiscal`,
		tagsIg: `${IG_BASE} ${IG_FISCAL}`, tagsFb: FB_FISCAL, tagsLi: LI_FISCAL
	},
	'multimoneda': {
		ig: `Una venta, tres monedas 💵💴🪙\n\nEn tu negocio cobras en dólares, bolívares y hasta euros — a veces en la misma venta.\n\naleru documenta cada pago en su moneda:\n📈 Tasa del día sola\n🧾 IGTF calculado\n✅ Un solo cierre de caja\n\nCero cuentas a mano 🚫🧮\n\n👉 aleruapp.com/empezar\n\n¿Cuántas monedas cobraste hoy? 👇`,
		fb: `Una venta, tres monedas 💵💴🪙\n\naleru documenta cada pago en su moneda — tasa del día e IGTF calculados solos ✅\n\nUn solo cierre de caja. Cero cuentas a mano.\n\naleruapp.com/empezar`,
		li: `Cobrar en tres monedas en la misma venta no debería exigir tres sistemas.\n\naleru documenta cada pago en su moneda con tasa del día e IGTF automático — un solo cierre de caja al final del día.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #MultiMoneda #IGTF #PagoMovil #Zelle`, tagsFb: `${FB_BASE} #PagoMovil`, tagsLi: `${LI_BASE} #Payments`
	},
	'fiscal': {
		ig: `Tu punto de venta emite factura fiscal legal 📄✨\n\n✅ Número de control automático\n✅ Imprenta digital autorizada por el SENIAT\n✅ Libros de ventas incluidos\n\nSin software extra. Sin costo adicional.\n\n👉 aleruapp.com/facturacion-fiscal\n\nGuarda esto si estás por formalizar 💾`,
		fb: `Tu punto de venta emite factura fiscal legal 📄\n\nNúmero de control + imprenta digital autorizada por el SENIAT + libros de ventas — sin software extra ✅\n\naleruapp.com/facturacion-fiscal`,
		li: `La facturación fiscal en Venezuela ya no requiere hardware dedicado ni software adicional.\n\naleru emite documentos con número de control vía imprentas digitales autorizadas por el SENIAT, y genera los libros de ventas automáticamente.\n\naleruapp.com/facturacion-fiscal`,
		tagsIg: `${IG_BASE} ${IG_FISCAL}`, tagsFb: FB_FISCAL, tagsLi: LI_FISCAL
	},
	'cobro-mixto': {
		ig: `—¿Cómo quieres pagar?\n—Mitad en dólares 💵, mitad en bolívares 💴\n\nEn la mayoría de los puntos eso es un dolor de cabeza 🤯\nEn aleru es un cobro normal:\n\n💵 $ + Bs + € en la misma venta\n📈 Tasa del día aplicada sola\n🧾 IGTF calculado automático\n\nUn solo cierre de caja. Cero calculadora 🚫🧮\n\n👉 aleruapp.com/empezar\n\n¿Cuántas calculadoras usas al día? 😅👇`,
		fb: `Mitad en dólares 💵, mitad en bolívares — un cobro normal en aleru.\n\nPagos mixtos ($, Bs, €) con tasa del día e IGTF calculados solos ✅\n\naleruapp.com/empezar`,
		li: `El comercio venezolano opera en varias monedas a la vez — el software de caja debería hacerlo igual.\n\naleru permite pagos mixtos ($, Bs, €) en una misma venta con conversión a tasa del día e IGTF automático. Un solo cuadre al final del día.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} ${IG_FISCAL} #PagoMovil #MultiMoneda #Zelle`, tagsFb: `${FB_BASE} #PagoMovil`, tagsLi: `${LI_BASE} #Payments`
	},
	'precio-abierto': {
		ig: `¿Y si vendes algo que no tiene precio fijo? 🤔\n\n🚚 El delivery\n🔧 La mano de obra\n💬 La consulta\n\nEse "son X bolívares" que se pacta en el momento.\n\nCon precio abierto el cajero indica el monto y listo — va directo a la factura 🧾 sin dar altas ni tocar el catálogo.\n\n👉 aleruapp.com/empezar\n\nEtiqueta a ese amigo que cobra servicios "a ojo" 👀👇`,
		fb: `¿Vendes servicios o montos que se pactan en el momento? 🤝\n\nPrecio abierto: el monto se indica en caja y va directo a la factura 🧾\n\naleruapp.com/empezar`,
		li: `No todo lo que se vende tiene SKU ni precio de lista: servicios, delivery, mano de obra.\n\naleru permite líneas de precio abierto — el cajero captura el monto acordado en el momento del cobro, con factura fiscal incluida.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} ${IG_EMPRENDE} #Servicios #Freelance`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'venta-offline': {
		ig: `Se fue el internet 🔌😱 ¿Cierras?\n\nCon aleru NO cierras:\n\n📲 Sigues vendiendo normal\n💾 Todo se guarda en el equipo\n🔄 Cuando vuelve la red se sincroniza solo\n\n0 ventas perdidas por culpa de la señal.\n\n👉 aleruapp.com/empezar\n\n¿A quién más le ha tumbado una venta la caída de internet? 🙋‍♂️👇`,
		fb: `Se fue el internet 🔌 — y la caja siguió vendiendo 🛒\n\naleru guarda las ventas en el equipo y las sincroniza solo cuando vuelve la red ✅\n\naleruapp.com/empezar`,
		li: `La conectividad en Venezuela no es un detalle menor — es continuidad de negocio.\n\naleru opera con cola offline en el punto de venta: las ventas se registran localmente y se sincronizan al recuperar la red.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #OfflineFirst #InternetVenezuela`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'comanda-cocina': {
		ig: `En tu restaurante, ¿cómo llega el pedido a cocina? 🍽️\n\n¿Grito? 🗣️ ¿Papelito que se moja y se pierde? 😬\n\nEn aleru la comanda llega sola a la estación:\n\n🔥 Cocina recibe al instante\n✅ Marca, despacha y entrega\n📲 Todo en vivo, sin tickets de papel\n\n👉 aleruapp.com/empezar\n\nDueños de restaurantes: esto les va a doler ver 😅🍽️`,
		fb: `Del cobro directo a cocina — sin papelitos 🍽️\n\nLas comandas de aleru llegan a cada estación en vivo ✅\n\naleruapp.com/empezar`,
		li: `Las comandas digitales por estación eliminan el cuello de botella caja↔cocina.\n\naleru enruta cada ítem a su área de preparación, con estados en vivo (recibido, preparando, listo, entregado).\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} ${IG_RESTA}`, tagsFb: `${FB_BASE} #Restaurantes`, tagsLi: `${LI_BASE} #Restaurantes`
	},
	'cuadre-caja': {
		ig: `El momento de la verdad: el cuadre 🧾😰\n\n📊 Jornadas y turnos conciliados\n👤 Descuadres por cajero, al detalle\n⏱️ El cierre toma minutos, no horas\n\nSin hojas de Excel armadas a las 8pm 🚫📊\n\n👉 aleruapp.com/empezar\n\n¿Cuánto tardas en cuadrar hoy? 👇`,
		fb: `El cierre del día en minutos, no horas ⏱️\n\naleru concilia jornadas y turnos: descuadres marcados por cajero, sin Excel ✅\n\naleruapp.com/empezar`,
		li: `La auditoría de caja no debería ser detective de Excel.\n\naleru concilia jornadas y turnos, marca hallazgos y mantiene el historial completo por caja y cajero.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Cuadre #ControlDeCaja #CierreDeCaja`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'hub-bolsillo': {
		ig: `Tu negocio completo, en el bolsillo 📱💚\n\n💼 Suite administrativa\n🛒 Punto de venta\n📦 Estaciones de despacho\n\nUn solo usuario, todos los módulos — del teléfono del dueño a la tablet del cajero.\n\n👉 aleruapp.com/empezar`,
		fb: `Administración, caja y despacho — un solo hub 📱\n\naleru corre en el teléfono del dueño y la tablet del cajero ✅\n\naleruapp.com/empezar`,
		li: `Un mismo negocio, varios frentes: administración, caja, despacho.\n\naleru los unifica en un hub multi-dispositivo con un solo usuario por persona.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #TodoEnUno #GestionDeNegocios`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'planes': {
		ig: `Dos formas de usar aleru — tú eliges 💚

📅 Suscripción desde $29/mes — todo el mes, todo incluido
🔋 Saldo prepago — recarga y se descuenta día a día

Y para empezar: 7 días GRATIS, sin tarjeta 🎁

👉 Precios y prueba en aleruapp.com/precios

¿Suscripción o saldo? ¿Cuál va con tu negocio? 👇`,
		fb: `Dos formas de usar aleru 💚

Suscripción desde $29/mes 📅 o saldo prepago que se consume día a día 🔋

7 días gratis para probar — sin tarjeta ✅

aleruapp.com/precios`,
		li: `aleru ofrece dos modalidades: suscripción desde $29/mes para operación continua, o saldo prepago que se consume por día de uso — además de 7 días de prueba sin tarjeta.

aleruapp.com/precios`,
		tagsIg: `${IG_BASE} ${IG_EMPRENDE} #SaaSVenezuela #PlanesYPrecios`, tagsFb: FB_BASE, tagsLi: `${LI_BASE} #Pricing`
	},
	'errores-cuadre': {
		ig: `Si tu caja no cuadra, casi seguro es uno de estos 👀\n\n❌ Cobrar en dos monedas sin anotar la tasa\n❌ Cuadernos que nadie revisa\n❌ Gastos del día "que se acuerda uno"\n❌ Fiados que nadie anotó\n\nEl sexto error: seguir haciéndolo a mano ✋📓\n\n👉 aleru lo resuelve — aleruapp.com/empezar\n\nGuarda esto para revisarlo en tu próximo cierre 💾`,
		fb: `5 errores que descuadran tu caja 👀 (y el sexto es seguir a mano)\n\nTasas mal anotadas, ventas en cuadernos, fiados sin registro.\n\naleruapp.com/empezar`,
		li: `Los descuadres de caja casi nunca son robo — son proceso.\n\nTasas anotadas mal, ventas en cuadernos, gastos no registrados, fiados sin rastro. Un sistema que lo captura todo en el momento elimina la mayoría.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Cuadre #ErroresComunes ${IG_EMPRENDE}`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'checklist-pos': {
		ig: `Checklist honesto para tu punto de venta ✅\n\n❓ ¿Convierte $, Bs y € a la tasa del día solo?\n❓ ¿Emite el documento fiscal al cobrar?\n❓ ¿Descuenta inventario en cada venta?\n❓ ¿Sigue vendiendo sin internet?\n\nSi respondiste "no" a alguno… te toca cambiar 😬\n\n👉 aleruapp.com/empezar\n\n¿Cuántos ítems pasó tu sistema? Cuéntanos 👇`,
		fb: `Checklist: lo que tu punto de venta debería hacer solo ✅\n\nMulti-moneda, fiscal al cobro, inventario vivo y operación offline.\n\naleruapp.com/empezar`,
		li: `4 capacidades que un punto de venta moderno en Venezuela debería cubrir de fábrica: multi-moneda real, emisión fiscal al cobro, inventario en vivo y operación offline.\n\naleru las trae todas. aleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Checklist #POSVenezuela`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'tres-monedas': {
		ig: `$ + Bs + € — en una misma venta 😮\n\n💵 La mitad en Zelle\n📲 Un poco en pago móvil\n🪙 El resto en efectivo\n\nNormal en Venezuela. Y con aleru también:\n\n📈 Conversión a la tasa del día\n🧾 IGTF calculado\n✅ Un solo cuadre\n\n👉 aleruapp.com/empezar\n\n¿Cómo manejas los pagos mixtos hoy? 👇`,
		fb: `Tres monedas en una misma venta 😮 — normal en Venezuela.\n\naleru convierte a la tasa del día y calcula el IGTF solo ✅\n\naleruapp.com/empezar`,
		li: `La realidad venezolana: el mismo cliente puede pagar en tres monedas en una sola venta.\n\naleru lo resuelve con conversión a tasa del día e IGTF automático — sin pasos manuales.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #MultiMoneda #IGTF #Zelle #PagoMovil`, tagsFb: `${FB_BASE} #PagoMovil`, tagsLi: `${LI_BASE} #Payments`
	},
	'dueño-tiempo': {
		ig: `3 horas al día cerrando el negocio ⏰😩\n\nCuadres, planillas, reconteo…\nson ~90 horas al mes que el sistema te devuelve 📅✨\n\n¿Qué harías con 90 horas extra? 🏖️👨‍👩‍👧\n\n👉 aleruapp.com/empezar\n\nEtiqueta a un dueño que viva esto 🙋‍♂️👇`,
		fb: `90 horas al mes se van en cuadres y planillas ⏰\n\nUn sistema que lo hace solo te las devuelve ✅\n\naleruapp.com/empezar`,
		li: `El cierre operativo diario le cuesta al dueño de negocio ~90 horas al mes en promedio.\n\nCuando el cuadre, el inventario y la facturación salen del mismo sistema, ese tiempo se recupera.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Productividad #DueñoDeNegocio ${IG_EMPRENDE}`, tagsFb: FB_BASE, tagsLi: `${LI_BASE} #Productividad`
	},
	'comandas-papel': {
		ig: `El ticket de papel se moja 💦, se quema 🔥, se pierde 🗑️\n\nLa comanda digital no.\n\n📲 Del cobro directo a cocina\n👨‍🍳 Cada estación ve lo suyo\n✅ Marca el avance en vivo\n\n👉 aleruapp.com/empezar\n\nRestaurantes: esta es la paz mental que buscaban 🍽️✨`,
		fb: `El papelito se moja, se quema, se pierde 🗑️ La comanda digital no ✅\n\nDel cobro directo a cada estación — en vivo.\n\naleruapp.com/empezar`,
		li: `Los tickets de papel son un punto de fallo en cualquier cocina.\n\nLas comandas digitales por estación dan visibilidad en vivo del flujo de preparación.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} ${IG_RESTA}`, tagsFb: `${FB_BASE} #Restaurantes`, tagsLi: `${LI_BASE} #Restaurantes`
	},
	'sin-internet': {
		ig: `Se fue el internet 🔌 ¿Cierras la caja?\n\nLa mayoría sí 😔 Con aleru:\n\n✅ Sigues cobrando normal\n💾 Todo se guarda en el equipo\n🔄 Se sincroniza solo al volver la señal\n\n0 ventas perdidas. Porque en Venezuela el negocio no puede parar por la red 🇻🇪\n\n👉 aleruapp.com/empezar\n\nCompártelo con quien haya vivido esto esta semana 😅👇`,
		fb: `0 ventas perdidas cuando se cae el internet 🔌\n\naleru sigue cobrando offline y sincroniza solo ✅\n\naleruapp.com/empezar`,
		li: `Continuidad operativa bajo conectividad intermitente: aleru encola las ventas en el equipo y sincroniza al recuperar red.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #OfflineFirst #InternetVenezuela`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'imprenta-duda': {
		ig: `¿Máquina fiscal o imprenta digital? 🤔\n\nLa mayoría no sabe que el SENIAT ya autorizó imprentas digitales 📄⚡\n\nTu software emite el documento fiscal directo:\n✅ Con número de control\n✅ Sin hardware obligatorio\n\nEsa diferencia cambia la ecuación de costos 💰\n\n👉 aleruapp.com/facturacion-fiscal`,
		fb: `¿Máquina fiscal o imprenta digital? 🤔\n\nEl SENIAT ya autorizó imprentas digitales — el documento sale del software ✅\n\naleruapp.com/facturacion-fiscal`,
		li: `¿Conoces la diferencia entre máquina fiscal e imprenta digital?\n\nEl SENIAT habilitó imprentas digitales autorizadas (TFHKA, CG Imprenta Digital, Unidigital): el documento fiscal se emite desde el software de gestión — sin hardware dedicado.\n\naleru se integra con las tres. aleruapp.com/facturacion-fiscal`,
		tagsIg: `${IG_BASE} ${IG_FISCAL} #MaquinaFiscal`, tagsFb: FB_FISCAL, tagsLi: LI_FISCAL
	},
	'factura-digital': {
		ig: `La factura digital YA llegó a Venezuela 📄⚡🇻🇪\n\nEl SENIAT autorizó las imprentas digitales:\n\n✅ Tu software emite el documento fiscal directo\n✅ Con número de control\n✅ Sin máquina fiscal\n\nQuien se adelanta hoy no corre detrás del calendario 🗓️\n\n👉 aleruapp.com/facturacion-fiscal\n\n¿Ya te lo habían contado? 👇`,
		fb: `La factura digital ya es legal en Venezuela 📄⚡\n\nImprentas digitales autorizadas por el SENIAT — número de control desde el software ✅\n\naleruapp.com/facturacion-fiscal`,
		li: `La facturación electrónica en Venezuela ya es realidad: el SENIAT autorizó imprentas digitales (TFHKA, CG Imprenta Digital, Unidigital) que emiten documentos fiscales vía software.\n\naleru se integra con ellas — número de control, libros fiscales y emisión al cobro en un solo sistema.\n\naleruapp.com/facturacion-fiscal`,
		tagsIg: `${IG_BASE} ${IG_FISCAL} #FacturaElectronica`, tagsFb: FB_FISCAL, tagsLi: LI_FISCAL
	},
	'seniat-2026': {
		ig: `La facturación electrónica deja de ser "para los grandes" 📄⚡\n\nEl SENIAT viene apretando el paso 🏛️ — la factura digital es el camino y tu negocio puede estar listo hoy, sin comprar equipos.\n\nNo esperes a que sea obligatorio para moverte ⏰\n\n👉 aleruapp.com/facturacion-fiscal\n\nGuarda este post — lo vas a necesitar 💾`,
		fb: `La factura digital va a ser el estándar, no la excepción 📄\n\nTu negocio puede estar listo hoy — sin comprar equipos ✅\n\naleruapp.com/facturacion-fiscal`,
		li: `Cada providencia del SENIAT apunta en la misma dirección: la factura digital va a ser el estándar, no la excepción.\n\nLos negocios que migren temprano evitan el apuro regulatorio. aleru ya factura con imprentas digitales autorizadas.\n\naleruapp.com/facturacion-fiscal`,
		tagsIg: `${IG_BASE} ${IG_FISCAL}`, tagsFb: FB_FISCAL, tagsLi: LI_FISCAL
	},
	'emprende-legal': {
		ig: `Emprender en Venezuela también es facturar legal 🇻🇪💪\n\n🍔 Tu delivery de empanadas\n🛍️ Tu tienda online\n🔧 Tu taller\n\nNo son "informales" si emiten documento.\n\nCon el RIF del negocio alcanza para:\n✅ Operar legal\n💵 Cobrar en cualquier moneda\n📦 Llevar inventario real desde el día uno\n\n👉 aleruapp.com/empezar\n\nEtiqueta al emprendedor que necesita leer esto 🙌👇`,
		fb: `Emprender también es facturar legal 🇻🇪\n\nCon el RIF alcanza: documento, multi-moneda e inventario desde el día uno ✅\n\naleruapp.com/empezar`,
		li: `La formalización de emprendimientos en Venezuela empieza por facturar correctamente.\n\naleru permite operar legal desde el primer día: documento fiscal, multi-moneda e inventario en un solo sistema accesible.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} ${IG_EMPRENDE} #FacturarLegal #FormalizaTuNegocio`, tagsFb: `${FB_BASE} #Emprendimiento`, tagsLi: `${LI_BASE} #Emprendimiento`
	},
	'fiados': {
		ig: `"Me anotas" 📝 — y el cuaderno se llena de tachones, nombres sin apellido y números que ya no cuadran 😩\n\nCon aleru el fiado se registra solo al vender:\n\n💰 Saldo vivo por cliente\n✅ Abonos parciales\n🚫 Límite de crédito para que el que más debe no siga fiando\n\n👉 aleruapp.com/empezar\n\n¿Cuántas páginas lleva tu cuaderno de fiados? 😅👇`,
		fb: `El fiado se registra solo al vender 📝\n\nSaldo por cliente, abonos parciales y límite de crédito — sin cuaderno ✅\n\naleruapp.com/empezar`,
		li: `Las cuentas por cobrar informales son el agujero silencioso del retail venezolano.\n\naleru las registra en la misma venta: saldo vivo, abonos parciales y límite de crédito por cliente.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Fiados #CuentasPorCobrar #BodegaVenezuela ${IG_EMPRENDE}`, tagsFb: `${FB_BASE} #Fiados`, tagsLi: LI_BASE
	},
	'comic-cuaderno': {
		ig: `LA ESQUINA — Cap. 1: "El Cuaderno" 🎬📓\n\nChamo Carlos juró que había pagado. El Cuaderno no decía ni quién cobró, ni cuándo 😩\n\nHasta que Yeison abrió aleru: pagó el martes a las 4:12, le quedan $8.20 — y dice quién cobró ✅\n\n¿Tu cuaderno también se acuerda de quién cobró? 😅👇\n\n👉 aleruapp.com/empezar`,
		fb: `LA ESQUINA — Cap. 1: "El Cuaderno" 🎬📓\n\nEl fiado de Chamo Carlos solo existía en el cuaderno… hasta que aleru mostró quién cobró, cuándo y cuánto queda ✅\n\naleruapp.com/empezar`,
		li: `Las cuentas por cobrar informales son el agujero silencioso del comercio venezolano — esta es la historia de una bodega real y su cuaderno.\n\naleru registra el fiado en la misma venta: saldo vivo, abonos y quién cobró.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #LaEsquina #Fiados #BodegaVenezuela ${IG_EMPRENDE}`, tagsFb: `${FB_BASE} #LaEsquina`, tagsLi: LI_BASE
	},
	'link-cobro': {
		ig: `Cobra sin que el cliente esté frente a ti 🔗💸\n\n1️⃣ Generas el link de cobro\n2️⃣ Lo mandas por WhatsApp 📲\n3️⃣ El cliente paga y reporta\n✅ Tú confirmas en un toque\n\nPerfecto para delivery, apartados y ventas por encargo 🛵\n\n👉 aleruapp.com/empezar\n\n¿Cuántas ventas por WhatsApp haces a la semana? 👇`,
		fb: `El link de cobro 🔗 lo mandas por WhatsApp, el cliente paga y reporta, tú confirmas ✅\n\nPara delivery y ventas por encargo.\n\naleruapp.com/empezar`,
		li: `El cobro a distancia sin integración compleja: aleru genera un link de pago por venta — el cliente reporta su pago y el cajero confirma.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #LinkDePago #VentasPorWhatsApp #Delivery ${IG_EMPRENDE}`, tagsFb: `${FB_BASE} #LinkDePago`, tagsLi: `${LI_BASE} #Payments`
	},
	'cuentas-abiertas': {
		ig: `"Sácale la cuenta a fulanito" 🗣️😅\n\nSi en tu negocio el cliente recorre charcutería 🥓, frutería 🍎 y víveres 🛒 antes de pagar, conoces el caos.\n\nCon cuentas abiertas cada cliente tiene su ticket en espera:\n\n➕ El cajero agrega lo que van pidiendo\n🧾 Cobra todo junto al final\n\n👉 aleruapp.com/empezar\n\nEtiqueta al que hace malabares con 3 cuentas a la vez 🤹👇`,
		fb: `Cuentas abiertas: cada cliente con su ticket en espera 🧾\n\nEl cajero suma lo que piden en cada mostrador y cobra todo junto ✅\n\naleruapp.com/empezar`,
		li: `En el retail venezolano el cliente no compra en una sola pasada — recorre mostradores.\n\naleru mantiene tickets en espera por cliente: el cajero agrega ítems por sección y cobra el total al final.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #CuentasAbiertas #BodegaVenezuela #Minimarket ${IG_EMPRENDE}`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'tasa-bcv': {
		ig: `La tasa del día, sin abrir otra app 📈✨\n\n🏛️ Tasa oficial BCV\n⭐ Tu preferencial\n💵 Precios en $ que salen en Bs al cobrar\n🧾 IGTF calculado solo\n\nNi calculadora ni doble anotación 🚫🧮\n\n👉 aleruapp.com/empezar\n\n¿Cuántas veces al día actualizas la tasa? 👇`,
		fb: `Tasa BCV oficial + preferencial 📈 — los precios se convierten solos al cobrar.\n\nIGTF automático ✅\n\naleruapp.com/empezar`,
		li: `La gestión multi-moneda exige tasas vivas: aleru opera con tasa oficial BCV y preferencial, convirtiendo precios y cobros automáticamente.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #TasaBCV #DolarHoy #MultiMoneda #IGTF`, tagsFb: `${FB_BASE} #TasaBCV`, tagsLi: LI_BASE
	},
	'proveedores': {
		ig: `El camión llegó 🚚, la factura quedó en el cuaderno…\ny nadie sabe cuánto se le debe a Polar 📦😅\n\nCon aleru:\n\n🧾 Registras la factura de compra cuando llega\n📦 La mercancía suma al inventario\n📅 La cuenta por pagar queda con su vencimiento\n\n👉 aleruapp.com/empezar\n\n¿A cuántos proveedores les llevas la cuenta en papel? 🤔👇`,
		fb: `Factura del proveedor registrada = 📦 mercancía al inventario + 📅 cuenta por pagar con vencimiento.\n\nAdiós cuaderno de deudas ✅\n\naleruapp.com/empezar`,
		li: `Las cuentas por pagar en papel generan sobrecostos y proveedores incumplidos.\n\naleru registra facturas de compra, impacta inventario y controla cada CXP con su vencimiento.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Proveedores #CuentasPorPagar #Inventario`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'dashboard': {
		ig: `¿Cuánto vendiste hoy? Si tienes que pensar, ya perdiste 📊😬\n\nEl tablero de aleru muestra:\n\n💵 Ventas del día\n🪙 Cobros por moneda\n📦 El pulso del negocio en vivo\n\nDesde el teléfono del dueño 📱\nNúmeros reales, no "más o menos".\n\n👉 aleruapp.com/empezar\n\n¿Desde dónde revisas tu negocio? 👇`,
		fb: `Ventas del día, cobros por moneda, stock — el negocio en números reales 📊\n\nDesde el teléfono del dueño 📱\n\naleruapp.com/empezar`,
		li: `La visibilidad operativa en tiempo real cambia la gestión diaria.\n\naleru consolida ventas, cobros multi-moneda e inventario en un tablero accesible desde cualquier equipo.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Dashboard #DatosEnVivo #ControlDeNegocio`, tagsFb: FB_BASE, tagsLi: `${LI_BASE} #Analytics`
	},
	'bienvenida': {
		ig: `👋 Hola, somos aleru.\n\nEl sistema que pone tu negocio en orden:\n\n🛒 Caja e inventario\n📦 Compras\n🍽️ Comandas\n💵 Finanzas\n\nCobras en Bs, $ y € 💰\nEmites documento fiscal 🧾\nFunciona hasta sin internet 📶\n\nHecho para negocios en Venezuela 🇻🇪\n\n👉 Pruébalo gratis 7 días — sin tarjeta\n\nSíguenos — esto apenas comienza 💚✨`,
		fb: `👋 Hola, somos aleru.\n\nPunto de venta, inventario, comandas y facturación fiscal en un solo sistema — cobras en Bs, $ y € 💵, hasta sin internet 📶\n\nHecho para negocios en Venezuela 🇻🇪 Pruébalo gratis 7 días — sin tarjeta`,
		li: `Presentamos aleru — la suite de gestión para negocios de venta al público en Venezuela.\n\nPunto de venta multi-moneda, inventario, comandas digitales, finanzas y facturación fiscal — cada negocio en una instancia dedicada.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} ${IG_EMPRENDE}`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'navidad-orden': {
		ig: `Diciembre es tu mejor mes del año 🎄✨\n\nY también el mes donde más plata se pierde por anotar mal:\n\n🛒 Más ventas\n💵 Más pagos mixtos\n🧾 Más cola en caja\n\nRegala orden a tu negocio esta Navidad 🎁 — que el 31 sepas exactamente cuánto ganaste 💰\n\n👉 aleruapp.com/empezar\n\n¿Listo para tu mejor diciembre? 🎄👇`,
		fb: `Diciembre es tu mejor mes 🎄 — que no se te pierda en el cuaderno.\n\nCobra rápido, cuadra solo, termina el año con el número exacto 💰\n\naleruapp.com/empezar`,
		li: `La temporada de fin de año multiplica el volumen — y los errores operativos manuales.\n\naleru escala el punto de venta sin fricción: pagos mixtos, cuadre automático y cierre exacto del año.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Navidad #Diciembre #VentasNavideñas #FinDeAño`, tagsFb: `${FB_BASE} #Navidad`, tagsLi: LI_BASE
	},
	'ep03-nochebuena': {
		ig: `Especial de Nochebuena 🎄🎬\n\nLa noche del 24, la Charcutería La Estrella está a reventar — hasta que se cae el internet en toda la cuadra 😰\n\nMateo, Valeria y Doña Carmen en el primer episodio animado de aleru: la caja que siguió vendiendo sin internet 💚\n\n👉 aleruapp.com/empezar\n\n¿A ti también se te ha caído el sistema en plena temporada? 👇`,
		fb: `Especial de Nochebuena 🎄\n\nLa noche del 24 se cae el internet en toda la cuadra — menos en la caja de La Estrella 🎬\n\nEpisodio animado de Mateo y Valeria: vender aunque se vaya el internet 💚\n\naleruapp.com/empezar`,
		li: `Especial de temporada: la noche del 24 de diciembre, una charcutería venezolana pierde internet en plena hora pico.\n\nPrimer episodio animado de "Mateo y Valeria" — cómo aleru sigue vendiendo sin conexión.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Navidad #Nochebuena #Animado #Charcuteria`, tagsFb: `${FB_BASE} #Nochebuena`, tagsLi: LI_BASE
	},
	'navidad-saludo': {
		ig: `¡Feliz Navidad de parte de todo aleru! 🎄✨\n\nQue esta noche cierres la caja temprano, brindes con los tuyos 🥂 y el 31 sepas exactamente cuánto ganaste este año 💰\n\nGracias por acompañarnos desde el primer día 💚\n\n👉 aleruapp.com/empezar\n\n¿Con quién brindas esta noche? 👇`,
		fb: `¡Feliz Navidad! 🎄\n\nQue tu negocio cierre el año con números claros y brindes tranquilo esta noche.\n\nDe parte de todo el equipo de aleru 💚\n\naleruapp.com/empezar`,
		li: `Feliz Navidad de parte del equipo de aleru.\n\nQue el 2026 cierre con números claros para todos los comercios que nos acompañaron en este primer año.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Navidad #Nochebuena #FelizNavidad #Diciembre`, tagsFb: `${FB_BASE} #Navidad`, tagsLi: LI_BASE
	},
	'ano-nuevo-saludo': {
		ig: `¡Feliz Año Nuevo de parte de todo aleru! 🎆✨\n\nQue el 2027 te encuentre con el negocio en orden:\n\n📊 Números claros\n💰 Caja cuadrada\n🕐 Y tiempo para ti\n\nBrinda tranquilo esta noche 🥂 — nos vemos el próximo año con más 💚\n\n👉 aleruapp.com/empezar\n\n¿Cuál es tu propósito de negocio para el 2027? 👇`,
		fb: `¡Feliz Año Nuevo! 🎆\n\nQue el 2027 te encuentre con números claros y la caja cuadrada.\n\nBrinda tranquilo — de parte de todo el equipo de aleru 💚\n\naleruapp.com/empezar`,
		li: `Feliz Año Nuevo de parte del equipo de aleru.\n\nQue el 2027 sea el año en que la operación deje de depender del cuaderno: números claros, caja cuadrada y tiempo para el dueño.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #AñoNuevo #Feliz2027 #Nochevieja #Propositos2027`, tagsFb: `${FB_BASE} #AñoNuevo`, tagsLi: LI_BASE
	},
	'vuelta-trabajo': {
		ig: `El 5 de enero todos vuelven 📅💪\n\nSe acabaron las hallacas — arranca el año laboral:\n\n✅ Caja lista desde la primera venta\n📊 Diciembre quedó registrado\n🧾 El 2027 empieza cuadrado\n\nQue la vuelta te encuentre con el negocio en orden 💚\n\n👉 aleruapp.com/empezar\n\n¿Ya abriste o arrancas el 5? 👇`,
		fb: `El 5 de enero todos vuelven 📅\n\nQue te encuentren con la caja lista: diciembre registrado y el 2027 arrancando cuadrado ✅\n\naleruapp.com/empezar`,
		li: `La primera semana de enero marca el ritmo del año operativo.\n\nVolver con la caja lista — diciembre registrado, inventario real y el cuadre automático desde la primera venta — cambia el arranque completo.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Enero2027 #VueltaAlTrabajo #AñoNuevo ${IG_EMPRENDE}`, tagsFb: `${FB_BASE} #Enero2027`, tagsLi: LI_BASE
	},
	'ads-vuelta': {
		ig: `El 5 de enero todos vuelven 📅💪\n\nQue te encuentren listo:\n\n💵 Primera venta del año — sin papeles sueltos\n📊 Diciembre registrado\n✅ Enero arranca limpio\n\n👉 Pruébalo gratis 7 días — sin tarjeta\n\nSíguenos para más 💚`,
		fb: `El 5 de enero todos vuelven 📅\n\nPrimera venta del año sin papeles sueltos 💵 diciembre registrado ✅ enero arranca limpio 🧾\n\naleruapp.com/empezar`,
		li: `La vuelta al trabajo de enero es el momento natural para cambiar de proceso.\n\naleru deja diciembre registrado y arranca el año con caja, ventas y stock en vivo.\n\naleruapp.com/empezar`,
		ad: {
			principal: `El 5 de enero todos vuelven 📅\n\nQue te encuentren listo: 💵 primera venta del año sin papeles sueltos, 📊 diciembre registrado y ✅ enero arrancando limpio.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Vuelve con el negocio en orden`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Enero2027 #VueltaAlTrabajo`, tagsFb: `${FB_BASE} #Enero2027`, tagsLi: LI_BASE
	},
	'cuesta-enero': {
		ig: `La cuesta de enero se sube con números 📉💪\n\nEnero pega duro — que no te agarre a ciegas:\n\n💸 Lo que te deben, claro y por cliente\n📊 Qué vendió diciembre — el número exacto\n🧾 Cada día cierra sin sorpresas\n\nNo es suerte, es tener la caja clara 💚\n\n👉 aleruapp.com/empezar\n\n¿Cómo va tu cuesta de enero? 👇`,
		fb: `La cuesta de enero se sube con números 📉\n\nLo que te deben por cliente 💸 qué vendió diciembre 📊 cada día cierra sin sorpresas ✅\n\naleruapp.com/empezar`,
		li: `La "cuesta de enero" venezolana se maneja mejor con visibilidad: cartera por cobrar clara, ventas del cierre de año registradas y cuadre diario sin sorpresas.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #CuestaDeEnero #Enero2027 #Finanzas #BodegaVenezuela`, tagsFb: `${FB_BASE} #CuestaDeEnero`, tagsLi: LI_BASE
	},
	'ads-cuesta-enero': {
		ig: `La cuesta de enero se sube con números 📉💪\n\nNo con suerte:\n\n💸 Lo que te deben, claro y por cliente\n📊 Diciembre quedó registrado\n🧾 Cada día cierra sin sorpresas\n\n👉 Pruébalo gratis 7 días — sin tarjeta\n\nSíguenos para más 💚`,
		fb: `La cuesta de enero se sube con números 📉\n\nLo que te deben por cliente 💸 diciembre registrado 📊 cada día cierra sin sorpresas ✅\n\naleruapp.com/empezar`,
		li: `Enero exige visibilidad financiera: cartera por cobrar, resultado del cierre de año y cuadre diario.\n\naleru lo pone en un solo panel desde el día uno.\n\naleruapp.com/empezar`,
		ad: {
			principal: `La cuesta de enero se sube con números 📉 — no con suerte.\n\n💸 Lo que te deben, claro y por cliente. 📊 Diciembre quedó registrado. 🧾 Cada día cierra sin sorpresas.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Sube enero con la caja clara`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #CuestaDeEnero #Enero2027 #Finanzas`, tagsFb: `${FB_BASE} #CuestaDeEnero`, tagsLi: LI_BASE
	},
	'propositos-negocio': {
		ig: `Propósitos 2027 que SÍ se cumplen ✅🎯\n\nPara tu negocio este año:\n\n1️⃣ Cuadrar caja sin pelear\n2️⃣ Dejar el cuaderno de fiados\n3️⃣ Vender en Bs, $ y €\n4️⃣ Facturar legal\n5️⃣ Saber qué vendiste ayer\n\nTachar propósitos es gratis — cumplirlos también si tienes el sistema 😏\n\n👉 aleruapp.com/empezar\n\n¿Cuál tachas primero? 👇`,
		fb: `Propósitos 2027 que sí se cumplen ✅\n\nCuadrar caja sin pelear 🧾 dejar el cuaderno 📓 vender en 3 monedas 💵 facturar legal 📄\n\naleruapp.com/empezar`,
		li: `Los propósitos operativos del año nuevo tienen algo en común: todos dependen de tener el negocio medido.\n\nCuadre, cartera, multi-moneda, fiscal y dashboard — ese es el checklist que un sistema resuelve desde el día uno.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Propositos2027 #AñoNuevo #Checklist ${IG_EMPRENDE}`, tagsFb: `${FB_BASE} #Propositos2027`, tagsLi: LI_BASE
	},
	'inventario-enero': {
		ig: `Enero empieza con el conteo general 📦✅\n\nDiciembre movió todo el stock — a contar:\n\n📦 Conteo por lotes y FEFO\n📊 Diferencias a la vista, no adivinadas\n🔧 Averías registradas\n🛒 Compras de enero con cabeza\n\nEl inventario que se cuenta en enero rinde todo el año 💪\n\n👉 aleruapp.com/empezar\n\n¿Cuándo hiciste tu último conteo? 👇`,
		fb: `Enero empieza con el conteo general 📦\n\nConteo por lotes, diferencias a la vista y averías registradas — el stock real desde el día uno ✅\n\naleruapp.com/empezar`,
		li: `El conteo general de enero es el punto de partida del año operativo: existencias reales, diferencias registradas y compras con criterio.\n\naleru lo maneja por lotes con FEFO y ajustes trazables.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Inventario #Conteo #Enero2027 #Bodega`, tagsFb: `${FB_BASE} #Inventario`, tagsLi: LI_BASE
	},
	'cuaderno-fiados': {
		ig: `El cuaderno de fiados te cuesta plata 💸📓\n\n❌ "Me anotas" sin nombre ni fecha\n❌ Abonos tachados que nadie entiende\n❌ El que más debe es el que más fía\n\nY el día que se pierde el cuaderno… se fue tu cartera completa 😱\n\naleru lo anota solo al vender:\n💰 Saldo · ✅ Abonos · 🚫 Límite por cliente\n\n👉 aleruapp.com/empezar\n\nCompártelo con quien aún lleva fiados en papel 📓👇`,
		fb: `El cuaderno de fiados cuesta plata 💸📓\n\naleru registra el fiado al vender: saldo vivo, abonos parciales, límite por cliente ✅\n\naleruapp.com/empezar`,
		li: `El "fiado en cuaderno" sigue siendo la norma en el retail de barrio — y su costo es invisible hasta que se calcula.\n\naleru lo convierte en cuentas por cobrar reales: saldo vivo, abonos parciales, límite de crédito.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Fiados #Cuaderno #BodegaVenezuela #Abasto ${IG_EMPRENDE}`, tagsFb: `${FB_BASE} #Fiados`, tagsLi: LI_BASE
	},
	'senales-sistema': {
		ig: `5 señales de que tu negocio ya necesita un sistema 🚨\n\n1️⃣ Cierras el día y no cuadra\n2️⃣ Dos monedas, dos calculadoras\n3️⃣ El stock vive en tu memoria\n4️⃣ Fiados y deudas en papeles\n5️⃣ El empleado pregunta cada precio\n\nSi marcaste dos… ya te cuesta más que el plan 😬💸\n\n👉 aleruapp.com/empezar\n\n¿Cuántas marcaste? Sé honesto 👇`,
		fb: `5 señales de que tu negocio necesita un sistema 🚨\n\nSi marcaste dos, ya te cuesta más que el plan 💸\n\naleruapp.com/empezar`,
		li: `¿Cuándo un negocio pequeño justifica un sistema de gestión? Cuando los errores operativos cuestan más que la suscripción.\n\nDescuadres, doble moneda manual, stock en memoria y cartera en papel son las señales clásicas.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Checklist #SistemaParaNegocios #GestionDeNegocios`, tagsFb: FB_BASE, tagsLi: `${LI_BASE} #SmallBusiness`
	},
	'providencia-93': {
		ig: `Providencia SNAT/2026/00093 📄 — lo que todo comercio debe saber\n\nEl SENIAT habilitó la factura por imprenta digital:\n\n✅ Tu software emite el documento fiscal\n✅ Con número de control\n✅ Sin máquina fiscal obligatoria\n\nLa migración que conviene adelantar ⏰\n\n👉 aleruapp.com/facturacion-fiscal\n\nGuarda este post y compártelo con tu contador 💾👇`,
		fb: `Providencia SNAT/2026/00093 📄 el SENIAT habilitó la factura por imprenta digital.\n\nTu software emite el documento fiscal — sin máquina obligatoria ✅\n\naleruapp.com/facturacion-fiscal`,
		li: `La Providencia SNAT/2026/00093 habilita el esquema de imprentas digitales: el documento fiscal con número de control se emite desde el software de gestión.\n\naleru se integra con TFHKA, CG Imprenta Digital y Unidigital.\n\naleruapp.com/facturacion-fiscal`,
		tagsIg: `${IG_BASE} ${IG_FISCAL} #Providencia #Contadores`, tagsFb: FB_FISCAL, tagsLi: LI_FISCAL
	},
	'precios-mente': {
		ig: `Los precios "de mente" cuestan $75 al mes 🧠💸\n\nLa matemática que duele:\n❌ $0,50 de error\n❌ × 5 ventas al día\n❌ = $75 perdidos en el mes\n\nMás del doble del plan Básico 😱\n\nCon cientos de productos, nadie recuerda todos los precios a tasa del día.\n\n👉 aleruapp.com/empezar\n\n¿Quién más cobra "de mente"? Confiesa 😅👇`,
		fb: `$75 al mes en errores de cálculo 💸 — más del doble del plan Básico.\n\nLos precios "de mente" salen caros.\n\naleruapp.com/empezar`,
		li: `El error humano en pricing tiene costo medible: $0.50 de error en 5 ventas diarias son $75 mensuales — más que un sistema completo.\n\naleru elimina el cálculo mental con precios a tasa del día.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #ErroresDeCaja #PrecioJusto #BodegaVenezuela`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-gancho': {
		ig: `¿Sigues cuadrando caja a las 8pm? 🕗😩\n\nHay otra forma:\n\n💵 Cobras en Bs, $ y €\n✅ El cuadre se hace solo\n📶 Funciona hasta sin internet\n\n👉 Pruébalo gratis 7 días — sin tarjeta\n\nSíguenos para más 💚`,
		fb: `¿Sigues cuadrando caja a las 8pm? 🕗\n\nCobra en Bs, $ y € 💵 cuadre automático ✅ funciona sin internet 📶\n\naleruapp.com/empezar`,
		li: `El cierre de caja manual sigue costando horas cada noche al comercio venezolano.\n\naleru lo automatiza: cobro multi-moneda, conciliación de jornada y operación offline.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿Sigues cuadrando caja a las 8pm? 🕗\n\nHay otra forma: 💵 cobras en Bs, $ y €, ✅ el cuadre se hace solo y 📶 funciona hasta sin internet.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Pon tu negocio en orden`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Cuadre #ControlDeCaja`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-velocidad': {
		ig: `20 segundos ⏱️⚡\n\nEso toma una venta completa en aleru:\n\n🛒 Catálogo → 💵 Cobro multi-moneda → 🧾 Documento fiscal\n\nAsí se siente cobrar rápido.\n\n👉 Míralo en aleruapp.com/empezar`,
		fb: `20 segundos ⏱️ venta completa con factura 🧾\n\nCatálogo → cobro multi-moneda → documento fiscal.\n\naleruapp.com/empezar`,
		li: `20 segundos por venta, con documento fiscal incluido.\n\nEl punto de venta de aleru emite el documento mientras cobra — sin pasos extra.\n\naleruapp.com/empezar`,
		ad: {
			principal: `20 segundos ⏱️ una venta completa, con factura.\n\n🛒 Catálogo → 💵 Cobro en Bs, $ o € → 🧾 Documento fiscal. Así se siente cobrar con aleru.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Cobra en 20 segundos`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #VentaRapida #TPV`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-fiscal': {
		ig: `Factura fiscal legal SIN máquina fiscal 📄✨\n\nEl SENIAT autorizó la imprenta digital:\n\n✅ Número de control al vender\n✅ IGTF calculado solo\n✅ Retenciones incluidas\n\n👉 aleruapp.com/facturacion-fiscal\n\nCompártelo con tu contador 💾👇`,
		fb: `Factura fiscal legal sin máquina fiscal 📄\n\nImprenta digital autorizada por el SENIAT — número de control, IGTF y retenciones automáticos ✅\n\naleruapp.com/facturacion-fiscal`,
		li: `La imprenta digital autorizada por el SENIAT elimina la máquina fiscal obligatoria.\n\naleru emite documentos con número de control al vender — IGTF, retenciones y libros incluidos.\n\naleruapp.com/facturacion-fiscal`,
		ad: {
			principal: `Factura fiscal legal sin máquina fiscal 📄\n\n✅ Número de control al vender\n✅ IGTF y retenciones calculados solos\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Facturación fiscal incluida`,
			descripcion: `TFHKA · CG · UniDigital`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} ${IG_FISCAL}`, tagsFb: FB_FISCAL, tagsLi: LI_FISCAL
	},
	'ads-offline': {
		ig: `Se fue el internet 🔌 ¿Cierras?\n\nCon aleru no cierras:\n\n🛒 Vendes\n💵 Cobras\n🧾 Facturas\n🔄 Todo se sincroniza solo cuando vuelve\n\n0 ventas perdidas por culpa de la señal 📶\n\n👉 aleruapp.com/empezar`,
		fb: `Se fue el internet 🔌 — y la caja siguió vendiendo 🛒\n\nTodo se sincroniza solo al volver la red ✅\n\naleruapp.com/empezar`,
		li: `La conectividad en Venezuela es continuidad de negocio.\n\naleru opera con cola offline: las ventas se registran localmente y se sincronizan al recuperar la red — sin duplicados.\n\naleruapp.com/empezar`,
		ad: {
			principal: `Se fue el internet. ¿Cierras? 🔌\n\nCon aleru no: 🛒 vendes, 💵 cobras y 🧾 facturas sin red. Todo se sincroniza solo cuando vuelve.\n\n0 ventas perdidas. 👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Vende hasta sin internet`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #OfflineFirst #InternetVenezuela`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-dueno': {
		ig: `Tu negocio completo, en el bolsillo 📱💚\n\n🛒 TPV para el cajero\n💼 Suite para administrar\n📦 Estaciones para despachar\n📊 Hub para ti\n\nUn solo usuario, todos los módulos — desde donde sea.\n\n👉 aleruapp.com/empezar`,
		fb: `Caja, administración, despacho — un solo sistema 📱\n\naleru corre en el teléfono del dueño y la tablet del cajero ✅\n\naleruapp.com/empezar`,
		li: `Administración, punto de venta y despacho en un hub multi-dispositivo.\n\naleru unifica la operación con un solo usuario por persona — visible desde cualquier equipo.\n\naleruapp.com/empezar`,
		ad: {
			principal: `Tu negocio completo, en el bolsillo 📱\n\n🛒 TPV · 💼 Suite · 📦 Estaciones · 📊 Hub — un solo usuario, todos los módulos. Revisa las ventas de hoy desde donde sea.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Todo tu negocio en un solo sistema`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #TodoEnUno #GestionDeNegocios`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-fiados': {
		ig: `El cuaderno de fiados te cuesta plata 💸📓\n\nSe tacha ❌ se moja 💦 no cuadra 🤯 — y el día que se pierde, se fue tu cartera 😱\n\naleru anota el fiado al vender:\n\n💰 Saldo vivo\n✅ Abonos parciales\n🚫 Límite por cliente\n\n👉 aleruapp.com/empezar`,
		fb: `El cuaderno de fiados cuesta plata 💸\n\naleru registra el fiado al vender: saldo vivo, abonos parciales, límite por cliente ✅\n\naleruapp.com/empezar`,
		li: `El fiado en cuaderno sigue siendo la norma — y su costo es invisible hasta que se calcula.\n\naleru lo convierte en cuentas por cobrar reales: saldo vivo, abonos parciales, límite de crédito.\n\naleruapp.com/empezar`,
		ad: {
			principal: `El cuaderno de fiados te cuesta plata 💸\n\nSe tacha, se moja, no cuadra 😩 aleru anota el fiado al vender: 💰 saldo vivo, ✅ abonos parciales y 🚫 límite por cliente.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Fiados digitales, sin papel`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Fiados #Cuaderno #BodegaVenezuela ${IG_EMPRENDE}`, tagsFb: `${FB_BASE} #Fiados`, tagsLi: LI_BASE
	},
	'ads-tasa': {
		ig: `¿A qué tasa vendiste hoy? 💱🤔\n\nLa respuesta importa: cada venta en otra moneda con la tasa equivocada te come el margen 📉\n\naleru trae la tasa del día y recalcula todos los precios — Bs, $ y €, solos.\n\n👉 aleruapp.com/empezar`,
		fb: `¿A qué tasa vendiste hoy? 💱\n\naleru aplica la tasa del día y recalcula los precios en Bs, $ y € — solos ✅\n\naleruapp.com/empezar`,
		li: `La multi-moneda sin gestión de tasa es margen perdido silencioso.\n\naleru aplica la tasa del día (oficial y preferencial) y recalcula precios y cobros automáticamente.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿A qué tasa vendiste hoy? 💱\n\naleru trae la tasa del día y recalcula todos los precios en Bs, $ y € — solos. Mezcla monedas en la misma venta 💵\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Tasa del día, siempre al día`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #TasaBCV #Dolar #MultiMoneda`, tagsFb: `${FB_BASE} #TasaBCV`, tagsLi: LI_BASE
	},
	'ads-whatsapp': {
		ig: `¿Vendes por WhatsApp? ¿Y el cobro? 🔗💸\n\n📲 Mandas un link con el monto cerrado\n💳 El cliente paga\n✅ El pago queda registrado solo\n\nSin perseguir transferencias 🚫 Sin capturas borrosas 🚫\nPerfecto para delivery 🛵\n\n👉 aleruapp.com/empezar`,
		fb: `¿Vendes por WhatsApp? Cobra con link 🔗\n\nMonto cerrado, pago registrado solo ✅\n\naleruapp.com/empezar`,
		li: `El canal de venta informal (WhatsApp) merece un cobro formal.\n\naleru genera links de cobro con monto cerrado — el pago se registra directo en la operación.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿Vendes por WhatsApp? ¿Y el cobro? 🔗\n\n📲 Manda un link con el monto cerrado — 💳 el cliente paga y ✅ queda registrado solo.\n\nSin perseguir transferencias. 👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Cobra por WhatsApp con link`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #WhatsApp #LinkDePago #Delivery #VentasOnline`, tagsFb: `${FB_BASE} #Delivery`, tagsLi: LI_BASE
	},
	'ads-precios-mente': {
		ig: `Los precios "de mente" cuestan $75 al mes 🧠💸\n\nLa matemática que duele:\n❌ $0,50 de error × 5 ventas al día = $75 perdidos 😱\n\nMás del doble del plan Básico.\n\n👉 aleruapp.com/empezar`,
		fb: `$75 al mes en errores de cálculo 💸 — los precios "de mente" salen caros.\n\naleruapp.com/empezar`,
		li: `El error humano en pricing tiene costo medible: $0,50 de error en 5 ventas diarias son $75 mensuales.\n\naleru elimina el cálculo mental con precios a tasa del día.\n\naleruapp.com/empezar`,
		ad: {
			principal: `Los precios "de mente" cuestan $75 al mes 🧠💸\n\nUn error de $0,50 en 5 ventas al día — y nadie lo nota 😬 aleru recalcula cada precio a la tasa del día.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Precios exactos, siempre`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #ErroresDeCaja #PrecioJusto`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-senales': {
		ig: `5 señales de que tu negocio ya necesita un sistema 🚨\n\n1️⃣ Cierras el día y no cuadra\n2️⃣ Dos monedas, dos calculadoras\n3️⃣ El stock vive en tu memoria\n4️⃣ Fiados y deudas en papeles\n5️⃣ El empleado pregunta cada precio\n\nSi marcaste dos… ya te cuesta más que el plan 😬\n\n👉 aleruapp.com/empezar`,
		fb: `5 señales de que tu negocio necesita un sistema 🚨\n\nSi marcaste dos, ya te cuesta más que el plan 💸\n\naleruapp.com/empezar`,
		li: `¿Cuándo un negocio pequeño justifica un sistema? Cuando los errores operativos cuestan más que la suscripción.\n\nDescuadres, doble moneda manual, stock en memoria y cartera en papel son las señales.\n\naleruapp.com/empezar`,
		ad: {
			principal: `5 señales de que tu negocio ya necesita un sistema 🚨\n\n✅ Cierras y no cuadra\n✅ Dos monedas, dos calculadoras\n✅ El stock vive en tu memoria\n✅ Fiados en papeles\n✅ Preguntan cada precio\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `¿Cuántas señales marcaste?`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Checklist #GestionDeNegocios`, tagsFb: FB_BASE, tagsLi: `${LI_BASE} #SmallBusiness`
	},
	'ads-restaurante': {
		ig: `¿Cómo llega el pedido a tu cocina? 🍽️🤔\n\n¿Grito? 🗣️ ¿Papelito que se moja? 💦\n\nEn aleru la comanda llega sola a cada estación:\n\n🔥 Cocina marca, despacha y entrega en vivo\n🪑 Cuentas abiertas por mesa\n\n👉 aleruapp.com/empezar`,
		fb: `Del cobro directo a cocina — sin papelitos 🍽️\n\nComandas por estación en vivo + cuentas abiertas por mesa ✅\n\naleruapp.com/empezar`,
		li: `Las comandas digitales por estación eliminan el cuello de botella caja↔cocina.\n\naleru enruta cada ítem a su área y maneja cuentas abiertas por mesa con estados en vivo.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿Cómo llega el pedido a tu cocina? 🍽️\n\n¿Grito? 🗣️ ¿Papelito? 💦 En aleru la comanda llega sola a cada estación 🔥 — y las cuentas de mesa se cierran al cobrar.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Comandas que llegan solas`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} ${IG_RESTA}`, tagsFb: `${FB_BASE} #Restaurantes`, tagsLi: `${LI_BASE} #Restaurantes`
	},
	'ads-precio-abierto': {
		ig: `¿Vendes servicios? ¿Montos que se pactan en el momento? 🤝\n\n🚚 Delivery\n🔧 Mano de obra\n💬 Consultas\n\nPrecio abierto: el cajero indica el monto y va directo a la factura 🧾 — sin dar altas ni tocar el catálogo.\n\n👉 aleruapp.com/empezar`,
		fb: `¿Vendes servicios o montos al momento? 🤝\n\nPrecio abierto: el monto se indica en caja y va directo a la factura 🧾\n\naleruapp.com/empezar`,
		li: `No todo lo que se vende tiene SKU: servicios, delivery, mano de obra.\n\naleru permite líneas de precio abierto — el monto acordado se captura en el cobro, con factura fiscal.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿Vendes servicios o montos que se pactan al momento? 🤝\n\nPrecio abierto: el cajero indica el monto y va directo a la factura — sin altas ni catálogo.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Vende lo que no tiene precio fijo`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Servicios #Freelance`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-compras': {
		ig: `El stock no se adivina. Se recibe. 📦\n\n📝 Orden de compra\n✅ Recepción contada por lotes\n📊 Stock actualizado\n🔔 Alertas antes del quiebre\n\nNi sobra. Ni falta.\n\n👉 aleruapp.com/empezar`,
		fb: `El stock no se adivina — se recibe 📦\n\nOrden → recepción → stock, un solo flujo. Con alertas de quiebre 🔔\n\naleruapp.com/empezar`,
		li: `La reposición informal es la causa #1 de quiebres y sobrestock.\n\naleru conecta orden de compra, recepción por lotes y stock en un solo flujo — con alertas operativas.\n\naleruapp.com/empezar`,
		ad: {
			principal: `El stock no se adivina. Se recibe 📦\n\n📝 Orden de compra → ✅ recepción por lotes → 📊 stock actualizado. 🔔 Alertas antes de que te quedes sin nada.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Compras que nunca fallan`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Inventario #Compras #StockControl`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-planes': {
		ig: `Un sistema completo — suscripción o saldo, tú eliges 💚

💼 Básico $29/mes — 1 caja · 1 estación · 3 usuarios
⭐ Comercio $55/mes — 2 cajas · 3 estaciones · fiscal incluido
🚀 Negocio $95/mes — 3 cajas · 6 estaciones · todo incluido
🔋 O saldo prepago — recargas y se descuenta día a día

🎁 Pago anual = 2 meses de regalo
✅ 7 días gratis, sin tarjeta

👉 aleruapp.com/precios`,
		fb: `Un sistema completo desde $29/mes 💚 — o saldo prepago por días 🔋

🎁 Pago anual = 2 meses de regalo · 7 días gratis sin tarjeta

aleruapp.com/precios`,
		li: `Un sistema de gestión completo, escalado al tamaño del negocio — suscripción desde $29/mes o saldo prepago por día de uso.

Pago anual = 2 meses de regalo · 7 días gratis sin tarjeta.

aleruapp.com/precios`,
		ad: {
			principal: `Un sistema completo para tu negocio desde $29/mes 💚

🛒 Caja, 📦 inventario, 🧾 compras, 🍽️ comandas y 📄 facturación fiscal. 🔋 O paga por días con saldo prepago.

👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `7 días gratis — sin tarjeta`,
			descripcion: `Suscripción o saldo — tú eliges`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #PlanesYPrecios #SaaSVenezuela ${IG_EMPRENDE}`, tagsFb: FB_BASE, tagsLi: `${LI_BASE} #Pricing`
	},
	'ads-demo': {
		ig: `No me creas a mí. Créale a la demo 👀\n\n60 segundos, gratis:\n\n🛒 Vendes\n💵 Cobras en Bs y $\n🧾 Sale tu factura\n\nSin registro 🚫 Sin tarjeta 🚫 Sin excusas ✅\n\n👉 aleruapp.com/empezar`,
		fb: `No me creas a mí — créale a la demo 👀\n\n60 segundos gratis: vende, cobra y factura. Sin registro ✅\n\naleruapp.com/empezar`,
		li: `La mejor prueba de un sistema es usarlo.\n\nLa demo pública de aleru corre una venta completa en ~60 segundos — sin registro.\n\naleruapp.com/empezar`,
		ad: {
			principal: `No me creas a mí. Créale a la demo 👀\n\n60 segundos gratis: 🛒 vendes, 💵 cobras en Bs y $, y 🧾 sale tu factura. Sin registro. Sin tarjeta.\n\n👉 aleruapp.com/empezar`,
			titulo: `Pruébalo en 60 segundos`,
			descripcion: `Demo abierta — sin registro`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #DemoGratis #PruebaGratis`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-cedula': {
		ig: `¿Cédula? Ya sé quién eres 🪪✨\n\n⌨️ Tecleas la cédula\n👤 El cliente se completa solo: nombre, RIF\n🧾 Listo para facturar o fiar\n\nSin formularios. Sin esperas. Registro en 3 segundos ⚡\n\n👉 aleruapp.com/empezar`,
		fb: `Tecleas la cédula 🪪 — el cliente se completa solo.\n\nNombre, RIF, listo para facturar ✅ Registro en 3 segundos ⚡\n\naleruapp.com/empezar`,
		li: `La identificación fiscal venezolana permite resolver el cliente con solo la cédula.\n\naleru consulta la identidad y completa el registro al instante — factura y fiado listos.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿Cédula? Ya sé quién eres 🪪\n\n⌨️ Tecleas la cédula y 👤 el cliente se completa solo — nombre, RIF, listo para facturar o fiar.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Clientes en 3 segundos`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Cedula #Clientes`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-igtf': {
		ig: `¿Cobras en dólares? El IGTF se hace solo 💵✨\n\nEl 3% que nadie quiere calcular:\n\n✅ aleru lo suma al cobrar en divisas\n🧾 Lo deja en la factura\n💳 Punto, billetera o efectivo\n\n👉 aleruapp.com/empezar`,
		fb: `El IGTF se calcula solo al cobrar en divisas 💵\n\n3% sumado y en la factura — sin calculadora ✅\n\naleruapp.com/empezar`,
		li: `El IGTF (3% sobre pagos en divisas) se calcula y documenta automáticamente.\n\naleru lo aplica al cobrar en $/€ y lo deja asentado en la factura.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿Cobras en dólares? El IGTF se hace solo 💵\n\nEl 3% se calcula y queda en la factura — punto, billetera, efectivo en divisas 💳\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `IGTF sin calculadora`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} ${IG_FISCAL} #IGTF #Divisas`, tagsFb: FB_FISCAL, tagsLi: LI_FISCAL
	},
	'ads-ticket': {
		ig: `La factura sale antes del cambio 🧾⚡\n\n🖨️ Ticket térmico al instante\n📏 58mm u 80mm\n🎨 Con el logo de TU negocio\n\nCobrar se siente profesional ✨\n\n👉 aleruapp.com/empezar`,
		fb: `Ticket térmico al instante 🧾 — con el logo de tu negocio.\n\n58mm u 80mm, sale antes del cambio ⚡\n\naleruapp.com/empezar`,
		li: `El documento térmico inmediato sigue siendo la prueba de compra más rápida.\n\naleru emite tickets de 58/80mm con la marca del negocio al cerrar la venta.\n\naleruapp.com/empezar`,
		ad: {
			principal: `La factura sale antes del cambio 🧾⚡\n\nTicket térmico al instante — 58mm u 80mm, con el logo de tu negocio.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Tickets con tu marca`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Ticket #Factura`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-undia': {
		ig: `Un día en tu negocio con aleru ☀️\n\n🕗 8:00 abres caja\n🛒 10:15 primera venta\n🍽️ 13:00 la comanda llega sola\n📶 16:40 vendes hasta sin internet\n✅ 18:05 cierras — y todo cuadró\n\nEl cierre toma 2 minutos ⏱️\n\n👉 aleruapp.com/empezar`,
		fb: `Un día en tu negocio con aleru ☀️\n\nAbres, vendes, despachas, cierras — y todo cuadró ✅\n\naleruapp.com/empezar`,
		li: `Una jornada operativa completa, de la apertura al cuadre.\n\naleru acompaña cada momento: caja, ventas, comandas, operación offline y conciliación del cierre.\n\naleruapp.com/empezar`,
		ad: {
			principal: `Un día en tu negocio con aleru ☀️\n\nAbres caja → vendes → la comanda llega sola → vendes hasta sin internet → cierras y todo cuadró ✅\n\nEl cierre toma 2 minutos. 👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Así se siente tu negocio en orden`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #UnDiaEnMiNegocio #DiaADia`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-mito': {
		ig: `¿Los sistemas son caros y enredados? 🤔\n\n💸 ¿Caros? $29/mes\n🧩 ¿Difíciles? Demo en 60 segundos\n⛓️ ¿Atado? Sin contrato\n\n👉 aleruapp.com/empezar`,
		fb: `¿Los sistemas son caros y enredados? 🤔\n\n$29/mes 💸 Demo en 60s ⚡ Sin contrato ✅\n\naleruapp.com/empezar`,
		li: `Las tres objeciones clásicas contra los sistemas de gestión: precio, complejidad y permanencia.\n\naleru las responde: $29/mes, demo pública en 60 segundos, sin contrato.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿Los sistemas son caros y enredados? 🤔\n\n💸 ¿Caros? $29/mes. 🧩 ¿Difíciles? Pruébalo en 60 segundos. ⛓️ ¿Atado? Sin contrato.\n\n👉 aleruapp.com/empezar`,
			titulo: `Sin excusas para ordenarte`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #SinExcusas #Emprendedor`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'ads-ano-nuevo': {
		ig: `Empieza el 2027 con el negocio en orden 🎆✨\n\n👋 Adiós cuaderno\n👋 Adiós Excel\n💚 Hola aleru: ventas, stock y caja en vivo desde el día uno\n\nLa mejor resolución de año nuevo es un negocio que se maneja solo 🎯\n\n👉 aleruapp.com/empezar`,
		fb: `Empieza el 2027 con el negocio en orden 🎆\n\nAdiós cuaderno 👋 adiós Excel — ventas, stock y caja en vivo ✅\n\naleruapp.com/empezar`,
		li: `El nuevo año es el mejor momento para cambiar el proceso operativo.\n\naleru arranca desde el día uno: ventas, inventario y finanzas en vivo.\n\naleruapp.com/empezar`,
		ad: {
			principal: `Empieza el 2027 con el negocio en orden 🎆\n\n👋 Adiós cuaderno. 👋 Adiós Excel. ✅ Ventas, stock y caja en vivo desde el día uno.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `La mejor resolución de año nuevo`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #AñoNuevo #2027 #Propositos`, tagsFb: `${FB_BASE} #AñoNuevo`, tagsLi: LI_BASE
	},
	'ads-navidad-cierre': {
		ig: `Diciembre vende más 🎄📈 Que no se pierda en el cuaderno.\n\n🛒 Más ventas\n💵 Más pagos mixtos\n🧾 Más cola en caja\n\n— y aleru lo anota todo ✍️\n\nEl 31 sabrás exactamente cuánto ganaste 💰\n\n👉 aleruapp.com/empezar`,
		fb: `Diciembre vende más 🎄 — que no se pierda en el cuaderno.\n\nEl 31 sabrás exactamente cuánto ganaste 💰\n\naleruapp.com/empezar`,
		li: `La temporada multiplica el volumen — y los errores manuales.\n\naleru captura cada venta y pago mixto para cerrar el año con el número exacto.\n\naleruapp.com/empezar`,
		ad: {
			principal: `Diciembre vende más 🎄 Que no se pierda en el cuaderno.\n\n🛒 Más ventas y 💵 pagos mixtos — aleru lo anota todo. El 31 sabrás exactamente cuánto ganaste 💰\n\n👉 aleruapp.com/empezar`,
			titulo: `Termina el año con el número exacto`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Navidad #Diciembre #VentasNavideñas`, tagsFb: `${FB_BASE} #Navidad`, tagsLi: LI_BASE
	},
	'ads-vencimiento': {
		ig: `¿Tienes productos por vencer? 📦⏰\n\n🔔 El sistema te avisa 5 días antes\n✅ El FEFO saca el lote más viejo primero en cada venta\n\nCero merma por olvido 🚫\n\n👉 aleruapp.com/empezar`,
		fb: `Productos por vencer 📦 el sistema avisa y los saca primero.\n\nFEFO en cada venta — cero merma por olvido ✅\n\naleruapp.com/empezar`,
		li: `La merma por vencimiento es un costo silencioso del retail de perecederos.\n\naleru alerta los lotes próximos a vencer y despacha FEFO automáticamente.\n\naleruapp.com/empezar`,
		ad: {
			principal: `¿Tienes productos por vencer? 📦⏰\n\n🔔 El sistema te avisa días antes y despacha el lote más viejo primero — cero merma por olvido.\n\n👉 Pruébalo gratis 7 días — sin tarjeta`,
			titulo: `Vende antes de que venza`,
			descripcion: `7 días gratis — sin tarjeta`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} #Inventario #FEFO #Farmacia #Bodega`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'dato-fiado': {
		ig: `El fiado que no se anota, no se cobra 📝💸\n\nLa matemática del cuaderno:\n\n❌ Tachones que ya no se entienden\n❌ "El que compra seguido" sin nombre\n❌ Abonos que nadie registró\n\n0% de lo que no está anotado vuelve a tu caja.\n\nCon aleru el fiado se registra al vender: saldo vivo, abonos parciales y límite por cliente.\n\n👉 aleruapp.com/empezar`,
		fb: `El fiado que no se anota, no se cobra 📝\n\naleru registra cada fiado al vender: saldo vivo, abonos y límite por cliente ✅\n\naleruapp.com/empezar`,
		li: `Las cuentas por cobrar informales son el agujero silencioso del retail venezolano: lo que no se registra no se cobra.\n\naleru convierte el fiado en CxC real: saldo vivo por cliente, abonos parciales y límite de crédito.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Fiados #CuentasPorCobrar #BodegaVenezuela ${IG_EMPRENDE}`, tagsFb: `${FB_BASE} #Fiados`, tagsLi: LI_BASE
	},
	'dato-cuadre': {
		ig: `¿Cuántos Excels abriste hoy para cuadrar? 📊😩\n\nLa respuesta ideal: cero.\n\n📋 Jornadas conciliadas solas\n👤 Descuadres marcados por cajero\n⏱️ El cierre toma minutos\n\nEl Excel de las 8pm se jubila.\n\n👉 aleruapp.com/empezar`,
		fb: `Excels abiertos a las 8pm para cuadrar: cero 📊\n\naleru concilia jornadas y turnos solo — hallazgos por cajero, sin hojas ni calculadora ✅\n\naleruapp.com/empezar`,
		li: `La conciliación manual de caja consume la última hora del día del comercio venezolano.\n\naleru concilia jornadas y turnos automáticamente: hallazgos por cajero, evidencia e impacto directo en finanzas.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Cuadre #ControlDeCaja #CierreDeCaja`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'dato-igtf': {
		ig: `3% de IGTF en cada cobro en divisas 💵📄\n\nCalcularlo a mano = un error por venta esperando a pasar.\n\nEn aleru:\n\n📈 Sale solo, a la tasa del día\n🧾 Va directo en la factura\n✅ Cero sumas manuales\n\n👉 aleruapp.com/empezar`,
		fb: `El 3% de IGTF se calcula solo 💵\n\nA la tasa del día, directo en la factura — sin sumas a mano ✅\n\naleruapp.com/empezar`,
		li: `El IGTF sobre cobros en divisas es un cálculo que se repite en cada venta — y cada repetición manual es un punto de error.\n\naleru lo aplica automáticamente a tasa del día, dentro del mismo documento de venta.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #IGTF #Impuestos #MultiMoneda #FacturacionFiscal`, tagsFb: `${FB_BASE} #IGTF`, tagsLi: `${LI_BASE} #Payments`
	},
	'dato-vencidos': {
		ig: `¿Cuánta mercancía se te ha vencido este año? 📦⏰\n\nLa merma por olvido no aparece en ningún cuaderno — pero cuesta.\n\nCon aleru:\n\n🔔 Aviso 5 días antes del vencimiento\n✅ El FEFO saca el lote más viejo primero en cada venta\n\nVende antes de que venza.\n\n👉 aleruapp.com/empezar`,
		fb: `El lote más viejo siempre sale primero 📦\n\naleru avisa 5 días antes del vencimiento y despacha FEFO solo — cero merma por olvido ✅\n\naleruapp.com/empezar`,
		li: `La merma por vencimiento es un costo silencioso del retail de perecederos: no se registra porque simplemente "desaparece".\n\naleru alerta los lotes próximos a vencer y aplica FEFO automático en cada despacho.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Inventario #FEFO #Vencimientos #Bodega #Farmacia`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'dato-margen': {
		ig: `¿Vendes a precio adivinado? 🤔💸\n\nCuando el precio no sale del costo + margen, puedes estar vendiendo a pérdida sin saberlo.\n\nEn aleru cada venta muestra la ganancia real — la que es, no la que parece.\n\n👉 aleruapp.com/empezar`,
		fb: `Ventas a precio adivinado: cero 💸\n\nEn aleru el precio sale de costo + margen y cada venta muestra la ganancia real ✅\n\naleruapp.com/empezar`,
		li: `Precios definidos "a ojo" esconden ventas a pérdida — el problema más común del comercio sin costeo.\n\naleru deriva el precio de costo + margen y expone la ganancia real por venta.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Margen #Costos #Precios #Rentabilidad`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'dato-precio': {
		ig: `Detall y mayoreo sin confundir al cajero 💵🏷️\n\nDos listas de precio en un mismo producto:\n\n🛒 Detall para el cliente de mostrador\n📦 Mayoreo para el que lleva volumen\n\nY la conversión a la tasa del día sale sola.\n\nEl cajero cobra — no calcula.\n\n👉 aleruapp.com/empezar`,
		fb: `Detall y mayoreo en un mismo producto 🏷️\n\nEl cajero cobra a la lista correcta — conversión a tasa del día incluida ✅\n\naleruapp.com/empezar`,
		li: `El comercio venezolano maneja detall y mayoreo en el mismo mostrador — y el error de precio es de caja.\n\naleru soporta listas múltiples por producto con conversión automática a la tasa del día.\n\naleruapp.com/empezar`,
		tagsIg: `${IG_BASE} #Mayoreo #Precios #MultiMoneda`, tagsFb: FB_BASE, tagsLi: LI_BASE
	},
	'comparativa-planes': {
		ig: `Tres planes + saldo prepago — un solo sistema 💚\n\n💼 Básico $29/mes — 1 caja · 1 estación · 3 usuarios\n⭐ Comercio $55/mes — 2 cajas · 3 estaciones · fiscal incluido\n🚀 Negocio $95/mes — 3 cajas · 6 estaciones · todo incluido\n🔋 O saldo: recarga y paga día a día, sin amarres\n\n🎁 Pago anual = 2 meses de regalo\n✅ 7 días gratis, sin tarjeta\n\n👉 aleruapp.com/precios\n\n¿Cuál le queda a tu negocio? 👇`,
		fb: `Planes desde $29/mes 💚 — o saldo prepago que se consume día a día 🔋\n\n🎁 Pago anual = 2 meses regalo · 7 días gratis sin tarjeta\n\naleruapp.com/precios`,
		li: `Un solo sistema, escalado al tamaño del negocio: suscripción desde $29/mes con facturación fiscal, o saldo prepago consumido por día de uso.\n\nPago anual = 2 meses de regalo · 7 días de prueba sin tarjeta.\n\naleruapp.com/precios`,
		tagsIg: `${IG_BASE} #PlanesYPrecios #SaaSVenezuela ${IG_EMPRENDE}`, tagsFb: FB_BASE, tagsLi: `${LI_BASE} #Pricing`
	},
	'saldo': {
		ig: `Paga tu sistema como recargas tu teléfono 🔋📲\n\nSin mensualidad amarrada:\n\n💵 Recargas el saldo que quieras\n📅 Se descuenta a diario, sin mensualidad\n📲 Pago móvil o débito inmediato — tú eliges\n\nSaldo en cero = se pausa; recargas y sigue. Así de simple.\n\n👉 Pruébalo primero — 7 días gratis en aleruapp.com/empezar\n\n¿Suscripción o saldo? ¿Cuál va contigo? 👇`,
		fb: `Tu sistema de gestión, por días 🔋\n\nRecarga saldo y tu plan se descuenta día a día — pago móvil o débito inmediato ✅\n\n7 días gratis para probar.\n\naleruapp.com/precios`,
		li: `El software de gestión también puede funcionar prepago.\n\naleru permite recargar saldo (pago móvil o débito inmediato) y consumirlo día a día — alternativa flexible a la suscripción desde $29/mes.\n\naleruapp.com/precios`,
		ad: {
			principal: `Paga tu sistema como recargas tu teléfono 🔋\n\n💵 Recargas el saldo que quieras · 📲 pago móvil o débito inmediato · 📅 se descuenta a diario.\n\nSin mensualidad amarrada. 👉 Pruébalo gratis 7 días`,
			titulo: `Paga por días, no por mes`,
			descripcion: `Saldo prepago — 7 días gratis`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} ${IG_EMPRENDE} #SaldoPrepago #PagoMovil`, tagsFb: FB_BASE, tagsLi: `${LI_BASE} #Pricing`
	},
	'prueba-gratis': {
		ig: `De ver esto a vender hoy: 2 clics 🖱️⚡\n\n1️⃣ Entras con tu cuenta de Google\n2️⃣ Le pones nombre a tu negocio\n✅ Tu tienda lista — 7 días gratis\n\nSin formularios eternos. Sin tarjeta. Sin excusas 🚫\n\n👉 aleruapp.com/empezar\n\n¿Cuánto tardaste la última vez en "crear una cuenta"? 😅👇`,
		fb: `Tu tienda en 2 clics 🖱️\n\nEntra con Google, ponle nombre a tu negocio y empieza hoy — 7 días gratis, sin tarjeta ✅\n\naleruapp.com/empezar`,
		li: `La fricción del registro mata la intención de compra.\n\naleru entra con Google en dos pasos y entrega la tienda propia con 7 días de prueba — sin tarjeta.\n\naleruapp.com/empezar`,
		ad: {
			principal: `2 clics y vendes hoy 🖱️⚡\n\nEntra con Google, ponle nombre a tu negocio y listo — 7 días gratis, sin tarjeta, sin formularios eternos.\n\n👉 Empieza ahora`,
			titulo: `Gratis 7 días — entra con Google`,
			descripcion: `Sin tarjeta · tu tienda en minutos`,
			cta: `Más información`
		},
		tagsIg: `${IG_BASE} ${IG_EMPRENDE} #PruebaGratis #Emprende`, tagsFb: FB_BASE, tagsLi: LI_BASE
	}
};

// Regla de hashtags por red (20-dic-2026): IG no acepta hashtags con
// mayúsculas → todo en minúsculas. FB: primera letra mayúscula y el
// resto en minúscula por hashtag. LI se queda como está.
const tagsIg = s => s.toLowerCase();
const tagsFb = s => s.split(' ').map(t =>
	t.startsWith('#') ? '#' + t.slice(1, 2).toUpperCase() + t.slice(2).toLowerCase() : t
).join(' ');

// Meta limita los enlaces orgánicos (8/mes sin Meta Verified — posts,
// reels y comentarios cuentan, y el contador de la Suite bloquea el post
// completo si cualquier pestaña lleva URL): los copys de IG y FB van SIN
// URL y el CTA pasa a "link en la bio". LinkedIn conserva aleruapp.com/empezar
// (plataforma distinta, sin límite) y el bloque ANUNCIO también (Ads
// Manager lleva la URL en su campo propio).
const sinLinks = s => s
	.replace(/Conoce[\w ]*?[\w.-]*aleruapp\.com\S*/gi, 'Conócenos — link en la bio')
	.replace(/en [\w.-]*aleruapp\.com\S*/gi, 'en la bio')
	.replace(/[\w.-]*aleruapp\.com\S*/gi, 'link en la bio');

// CTA de engagement rotativo (23-dic): alternar el llamado entre
// guardar / compartir / seguir — el save-share-follow es la señal
// que el algoritmo premia con alcance y la que convierte en
// seguidores (no solo tráfico al link). Rota por índice de pieza
// para que la parrilla quede variada y determinista.
const ENGAGE = [
	'💾 Guarda este post',
	'📤 Mándaselo a un dueño de negocio',
	'💚 Síguenos para tips de negocio en Venezuela'
];

// COPY universal (23-dic): un solo texto para las 4 redes — el límite
// más bajo es Threads (500 chars). Se usa el cuerpo compacto (fb) +
// CTA de engagement rotativo + hashtags de IG en minúscula recortados
// para no pasar de ~480; en Threads solo la primera etiqueta es
// clickeable (el resto queda como texto, inofensivo). Un solo pegado
// en la pestaña "Plantilla" de Metricool aplica a las 4 redes.
const uni = (c, i) => {
	const cuerpo = sinLinks(c.fb);
	const cta = ENGAGE[i % ENGAGE.length];
	const budget = 480 - cuerpo.length - cta.length - 4;
	const tags = [];
	for (const t of tagsIg(c.tagsIg).split(' ')) {
		const extra = tags.length ? tags.join(' ').length + 1 + t.length : t.length;
		if (extra > budget || tags.length >= 10) break;
		tags.push(t);
	}
	return `${cuerpo}\n\n${cta}\n\n${tags.join(' ')}`;
};

// === API para el pipeline ===
// copyUniversal(slug): el === COPY === de la pieza (lo que va al MCP).
// El índice para el CTA rotativo es la posición en COPYS — determinista.
export const copyUniversal = (slug) => {
	const i = Object.keys(COPYS).indexOf(slug);
	if (i < 0) throw new Error(`copy desconocido: ${slug}`);
	return uni(COPYS[slug], i);
};
export const anuncio = (slug) => COPYS[slug]?.ad ?? null;
export { COPYS };

// === Campañas de pauta → pautas/<campaña>/ ===
// Cada carpeta: campaña.txt (config para Metricool Anuncios) +
// <creativo>.txt por pieza (asset + bloque ANUNCIO). La pauta NO va
// por MCP — se crea a mano; estos archivos son lo que se pega.
const CAMPAÑAS = {
	'trafico-frio-dic': {
		nombre: 'aleru — Tráfico · Frío',
		objetivo: 'Tráfico → sitio web',
		url: 'https://aleruapp.com/empezar',
		presupuesto: '$5/día CBO · volumen más alto',
		fechas: '19 → 31 dic 2026',
		segmentacion: 'Venezuela · Comercios · 25-55 · Advantage+ audience/ubicaciones',
		cta: 'Más información', formato: '9:16 Original',
		pagador: 'Alejandro Ruiz', beneficiario: 'aleru',
		estado: 'muere 31-dic — NO tocar (editarla reinicia el aprendizaje)',
		nota: '732 conversiones al 23-dic — referencia del test estático',
		creativos: [
			{ slug: 'ads-whatsapp', asset: 'social/tiktok-meta/whatsapp.mp4' },
			{ slug: 'ads-gancho', asset: 'social/tiktok-meta/gancho.mp4' },
			{ slug: 'ads-senales', asset: 'social/tiktok-meta/senales.mp4' },
		],
	},
	'estatico-test': {
		nombre: 'aleru — Estático Test',
		objetivo: 'Tráfico',
		url: 'https://aleruapp.com/empezar/cuaderno',
		presupuesto: '$2/día',
		fechas: '23 dic → 7 ene (test estático vs reels)',
		segmentacion: 'Venezuela · 25-55 · FB+IG feed+stories',
		pagador: 'Alejandro Ruiz', beneficiario: 'aleru',
		estado: 'eliminada 28-dic (estático confirmó menor rendimiento)',
		creativos: [{ slug: 'ads-fiados', asset: 'social/ig-fb/flyers/flyer-fiados.png' }],
	},
	'interaccion-enero': {
		nombre: 'aleru — Interacción · Enero',
		objetivo: 'Interacción (Engagement) — seguidores, visitas a perfil, likes/comentarios',
		nota_objetivo: 'NO es tráfico: no lleva URL de destino, optimiza para gente que interactúa',
		presupuesto: '$2/día — SUSTITUIDA por boost de IG ($5/día, prueba del usuario desde 28-dic)',
		fechas: 'en pausa — el boost de IG cubre el objetivo; evaluar a las 2 semanas',
		segmentacion: 'Venezuela · 25-55 · Advantage+ (misma audiencia que tráfico)',
		donde: 'Ads Manager — Metricool Anuncios solo admite IMAGEN; el creativo es reel 9:16',
		placements: 'Advantage+ (que Meta incluya Reels/Stories — ahí está la audiencia)',
		nota: 'Compra la "participación" que no da el tiempo: visitas a perfil y follows de gente real VE. Quien interactúa entra a audiencias de retargeting para la campaña de tráfico.',
		creativo_a_usar: 'El reel con mejor retención de diciembre — elegir el 7-ene con métricas (candidatos abajo)',
		pagador: 'Alejandro Ruiz', beneficiario: 'aleru',
		estado: 'planeada',
		creativos: [
			{ slug: 'ads-senales', asset: 'social/tiktok-meta/senales.mp4' },
			{ slug: 'ads-gancho', asset: 'social/tiktok-meta/gancho.mp4' },
			{ slug: 'ads-dueno', asset: 'social/tiktok-meta/dueno.mp4' },
		],
	},
	'trafico-avatar': {
		nombre: 'aleru — Tráfico · Avatar',
		objetivo: 'Tráfico → sitio web',
		url: 'POR ANUNCIO — cada creativo aterriza en su landing de ángulo',
		presupuesto: '$5/día CBO · volumen más alto',
		fechas: 'desde ~1-ene-2027 → fin de enero 2027 (relevo de Frío al morir)',
		segmentacion: 'Venezuela · 25-55 · Advantage+ audience/ubicaciones',
		cta: 'Más información', formato: '9:16 Original',
		pagador: 'Alejandro Ruiz', beneficiario: 'aleru',
		estado: 'planeada para enero — creativos y URLs listos en esta carpeta',
		nota: 'Fórmula Venko: reel avatar UGC que nombra la fricción → landing del ángulo. Rotar creativos por CPC ≥1 semana.',
		creativos: [
			{ slug: 'ads-fiados', asset: 'social/tiktok-meta/fiados.mp4', url: 'https://aleruapp.com/empezar/cuaderno' },
			{ slug: 'ads-offline', asset: 'social/tiktok-meta/offline.mp4', url: 'https://aleruapp.com/empezar/internet' },
			{ slug: 'ads-tasa', asset: 'social/tiktok-meta/tasa.mp4', url: 'https://aleruapp.com/empezar/vuelto' },
		],
	},
};

// Ejecutado como script: regenera pautas/. Importado: solo exporta.
const esMain = process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/copys.mjs');
if (esMain) {
	let n = 0;
	for (const [slug, camp] of Object.entries(CAMPAÑAS)) {
		const dir = `./pautas/${slug}`;
		mkdirSync(dir, { recursive: true });
		const cfg = [`# ${camp.nombre}`, '',
			...Object.entries(camp).filter(([k]) => k !== 'nombre' && k !== 'creativos')
				.map(([k, v]) => `${k}: ${v}`)].join('\n');
		writeFileSync(`${dir}/campaña.txt`, cfg + '\n');
		for (const cr of camp.creativos) {
			const ad = anuncio(cr.slug);
			if (!ad) { console.warn(`  ⚠ ${cr.slug} no tiene bloque ad`); continue; }
			writeFileSync(`${dir}/${cr.slug}.txt`,
				`asset: ${cr.asset}\nurl: ${cr.url || camp.url || '—'}\n\n=== ANUNCIO ===\nTexto principal:\n${ad.principal}\n\nTítulo: ${ad.titulo}\nDescripción: ${ad.descripcion}\nCTA sugerido: ${ad.cta}\n`);
			n++;
		}
	}
	console.log(`${Object.keys(CAMPAÑAS).length} campañas · ${n} creativos → pautas/`);
}
