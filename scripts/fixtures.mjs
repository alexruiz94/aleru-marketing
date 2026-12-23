// Datos enlatados para las capturas — una bodega venezolana creíble.
// Las formas siguen ui/src/api/types.ts; lo que no tiene fixture cae
// al fallback (lista vacía / null) y la página degrada con gracia.

const hoy = new Date();
const iso = (d) => d.toISOString();
const dia = (n, h = 0, m = 0) => {
	const d = new Date(hoy);
	d.setDate(d.getDate() - n);
	d.setHours(h, m, 0, 0);
	return iso(d);
};
const haceMin = (m) => iso(new Date(Date.now() - m * 60000));

// ---------- catálogo ----------
const unidades = [
	{ id: 1, nombre: 'unidad', simbolo: 'un' },
	{ id: 2, nombre: 'kilogramo', simbolo: 'kg' },
	{ id: 3, nombre: 'litro', simbolo: 'L' }
];

const familias = [
	{ id: 1, nombre: 'Bebidas', descripcion: null, subFamilias: [] },
	{ id: 2, nombre: 'Snacks y dulces', descripcion: null, subFamilias: [] },
	{ id: 3, nombre: 'Alimentos', descripcion: null, subFamilias: [] },
	{ id: 4, nombre: 'Frutas y verduras', descripcion: null, subFamilias: [] },
	{ id: 5, nombre: 'Limpieza y hogar', descripcion: null, subFamilias: [] },
	{ id: 6, nombre: 'Comida preparada', descripcion: null, subFamilias: [] }
];

const ALMACEN = { id: 1, nombre: 'Tienda principal', descripcion: 'salón de ventas + reserva', direccion: null, telefono: null, principal: true, estado: 'Activo', permiteDeduccionVentas: true, permiteAumentoCompras: true };
const AREA = { id: 1, codigo: 'AREA-01', nombre: 'Cocina / preparados', estado: 'Activo' };

// (nombre, familiaId, unidad, precio USD, stock, comanda?)
const CAT = [
	['Refresco 355ml', 1, 1, 0.8, 240],
	['Agua mineral 600ml', 1, 1, 0.5, 300],
	['Jugo de naranja 1L', 1, 3, 1.8, 60],
	['Cerveza 355ml', 1, 1, 1.2, 180],
	['Café molido 250g', 1, 1, 4.5, 40],
	['Papas fritas 150g', 2, 1, 1.1, 120],
	['Chocolate con leche 40g', 2, 1, 0.9, 150],
	['Galletas surtidas 300g', 2, 1, 2.2, 80],
	['Arroz premium 1kg', 3, 2, 1.6, 200],
	['Pasta spaghetti 500g', 3, 1, 1.0, 160],
	['Atún en lata 170g', 3, 1, 2.4, 90],
	['Aceite de maíz 1L', 3, 3, 3.8, 70],
	['Harina de maíz 1kg', 3, 1, 1.3, 140],
	['Plátano (kg)', 4, 2, 0.7, 85],
	['Tomate (kg)', 4, 2, 1.1, 60],
	['Cebolla (kg)', 4, 2, 0.9, 70],
	['Detergente líquido 1L', 5, 3, 3.2, 45],
	['Papel higiénico 4 rollos', 5, 1, 2.6, 55],
	['Jabón de lavavajilla 250g', 5, 1, 1.5, 65],
	['Empanada de queso', 6, 1, 1.5, 40, true],
	['Arepa rellena', 6, 1, 2.5, 30, true],
	['Jugo natural del día', 6, 1, 1.2, 25, true]
];

const fam = (id) => familias.find((f) => f.id === id);
const unidad = (id) => unidades.find((u) => u.id === id);

const productos = CAT.map(([n, f, u, p, s, cmd], i) => ({
	id: i + 1,
	codigo: `PRD-${String(i + 1).padStart(6, '0')}`,
	codigoBarras: `7500000000${String(i + 1).padStart(2, '0')}`,
	nombreCorto: n,
	nombreLargo: n,
	descripcion: null,
	familiaId: f,
	familiaNombre: fam(f).nombre,
	subFamiliaId: null,
	subFamiliaNombre: null,
	unidadMedidaId: u,
	unidadMedidaSimbolo: unidad(u).simbolo,
	estado: 'Activo',
	habilitadoVenta: true,
	permiteVentaMayor: false,
	cantidadMinimaMayor: null,
	almacenPorDefecto: true,
	almacenIdPorDefecto: ALMACEN.id,
	permiteCantidadesNoExactas: unidad(u).simbolo === 'kg',
	generaComandaPreparacion: !!cmd,
	precioAbierto: false,
	areaPreparacionId: cmd ? AREA.id : null,
	porcentajeUtilidadNeta: 35,
	porcentajeUtilidadNetaMayor: null,
	codigoRapido: String(i + 1).padStart(6, '0'),
	esPerecedero: f === 4 || f === 6,
	diasVidaUtil: f === 4 || f === 6 ? 3 : null,
	diasAlertaVencimiento: f === 4 || f === 6 ? 1 : null,
	manejaStock: true,
	imagenArchivoId: null,
	imagenUrl: null,
	impuestoId: f === 6 ? 3 : 1,
	alicuotaIva: f === 6 ? 0 : 16,
	stockTotal: s,
	precios: [
		{
			id: i + 1,
			precioCompra: +(p * 0.65).toFixed(2),
			precioVenta: p,
			precioVentaMayor: null,
			monedaCompra: 'Usd',
			monedaVenta: 'Usd',
			monedaVentaMayor: null,
			estado: 'Activo',
			fecha: dia(30)
		}
	]
}));

// servicio de precio abierto — el cajero declara el monto (sin precios)
productos.push({
	id: productos.length + 1,
	codigo: `PRD-${String(productos.length + 1).padStart(6, '0')}`,
	codigoBarras: null,
	nombreCorto: 'Delivery a domicilio',
	nombreLargo: 'Delivery a domicilio — costo según zona',
	descripcion: 'Costo acordado con el cliente',
	familiaId: 6,
	familiaNombre: fam(6).nombre,
	subFamiliaId: null,
	subFamiliaNombre: null,
	unidadMedidaId: 1,
	unidadMedidaSimbolo: 'un',
	estado: 'Activo',
	habilitadoVenta: true,
	permiteVentaMayor: false,
	cantidadMinimaMayor: null,
	almacenPorDefecto: true,
	almacenIdPorDefecto: ALMACEN.id,
	permiteCantidadesNoExactas: false,
	generaComandaPreparacion: false,
	areaPreparacionId: null,
	precioAbierto: true,
	porcentajeUtilidadNeta: 35,
	porcentajeUtilidadNetaMayor: null,
	codigoRapido: String(productos.length + 1).padStart(6, '0'),
	esPerecedero: false,
	diasVidaUtil: null,
	diasAlertaVencimiento: null,
	manejaStock: false,
	imagenArchivoId: null,
	imagenUrl: null,
	impuestoId: 1,
	alicuotaIva: 16,
	stockTotal: 0,
	precios: []
});

// ---------- finanzas ----------
const cajaBs = { id: 1, codigo: 'EF-BS', nombre: 'Gaveta Bs', moneda: 'Bs', estado: 'Activo', saldo: 4205.3 };
const cajaUsd = { id: 2, codigo: 'EF-USD', nombre: 'Gaveta USD', moneda: 'Usd', estado: 'Activo', saldo: 318.75 };

const bancos = [
	{
		id: 1, codigo: 'BNC-01', nombre: 'Banesco',
		cuentas: [
			{ id: 1, codigo: 'CTA-01', bancoId: 1, bancoNombre: 'Banesco', nombreCuenta: 'Corriente Bs', numeroCuenta: '0134-0056-78-9012345678', titular: 'Bodega La Esquina, C.A.', identificacionTitular: 'J-30445566-7', tipoCuenta: 'Corriente', telefono: null, estado: 'Activo', saldo: 28740.5, moneda: 'Bs' }
		]
	},
	{
		id: 2, codigo: 'BNC-02', nombre: 'Mercantil',
		cuentas: [
			{ id: 2, codigo: 'CTA-02', bancoId: 2, bancoNombre: 'Mercantil', nombreCuenta: 'Corriente Bs', numeroCuenta: '0105-0234-56-7890123456', titular: 'Bodega La Esquina, C.A.', identificacionTitular: 'J-30445566-7', tipoCuenta: 'Corriente', telefono: null, estado: 'Activo', saldo: 15210.0, moneda: 'Bs' }
		]
	}
];

const billeteras = [
	{
		id: 1, codigo: 'WAL-01', nombre: 'Pago móvil',
		cuentas: [
			{ id: 1, codigo: 'WCTA-01', billeteraId: 1, billeteraNombre: 'Pago móvil', nombreTitular: 'Bodega La Esquina, C.A.', correo: 'pagos@laesquina.com', identificadorPago: '0414-5551234', estado: 'Activo', saldo: 3340.2, moneda: 'Bs' }
		]
	},
	{
		id: 2, codigo: 'WAL-02', nombre: 'Zelle',
		cuentas: [
			{ id: 2, codigo: 'WCTA-02', billeteraId: 2, billeteraNombre: 'Zelle', nombreTitular: 'Bodega La Esquina, C.A.', correo: 'laesquina@zelle.com', identificadorPago: null, estado: 'Activo', saldo: 615.0, moneda: 'Usd' }
		]
	}
];

const metodosPago = [
	{ id: 1, codigo: 'MP-EFUSD', descripcion: 'Efectivo USD', estado: 'Activo', tipo: 'Efectivo', bancoId: null, bancoNombre: null, cuentaBancoId: null, cuentaBancoNombre: null, usaTerminalBancario: false, billeteraId: null, billeteraNombre: null, cuentaBilleteraId: null, cuentaBilleteraNombre: null, cajaEfectivoId: 2, cajaEfectivoNombre: 'Gaveta USD', codigoRapido: '1' },
	{ id: 2, codigo: 'MP-EFBS', descripcion: 'Efectivo Bs', estado: 'Activo', tipo: 'Efectivo', bancoId: null, bancoNombre: null, cuentaBancoId: null, cuentaBancoNombre: null, usaTerminalBancario: false, billeteraId: null, billeteraNombre: null, cuentaBilleteraId: null, cuentaBilleteraNombre: null, cajaEfectivoId: 1, cajaEfectivoNombre: 'Gaveta Bs', codigoRapido: '2' },
	{ id: 3, codigo: 'MP-PM', descripcion: 'Pago móvil', estado: 'Activo', tipo: 'Digital', bancoId: null, bancoNombre: null, cuentaBancoId: null, cuentaBancoNombre: null, usaTerminalBancario: false, billeteraId: 1, billeteraNombre: 'Pago móvil', cuentaBilleteraId: 1, cuentaBilleteraNombre: 'Bodega La Esquina', cajaEfectivoId: null, cajaEfectivoNombre: null, codigoRapido: '3' },
	{ id: 4, codigo: 'MP-ZELLE', descripcion: 'Zelle', estado: 'Activo', tipo: 'Digital', bancoId: null, bancoNombre: null, cuentaBancoId: null, cuentaBancoNombre: null, usaTerminalBancario: false, billeteraId: 2, billeteraNombre: 'Zelle', cuentaBilleteraId: 2, cuentaBilleteraNombre: 'Bodega La Esquina', cajaEfectivoId: null, cajaEfectivoNombre: null, codigoRapido: '4' },
	{ id: 5, codigo: 'MP-PUNTO', descripcion: 'Punto de venta / tarjeta', estado: 'Activo', tipo: 'Bancario', bancoId: 1, bancoNombre: 'Banesco', cuentaBancoId: 1, cuentaBancoNombre: 'Corriente Bs', usaTerminalBancario: true, billeteraId: null, billeteraNombre: null, cuentaBilleteraId: null, cuentaBilleteraNombre: null, cajaEfectivoId: null, cajaEfectivoNombre: null, codigoRapido: '5' }
];

const tasas = [
	{ id: 1, monedaOrigen: 'Usd', monedaDestino: 'Bs', valor: 42.5, simbologia: 'Bs/USD', fuente: 'Bcv', estado: 'Activo', fechaRegistro: dia(0, 8) },
	{ id: 2, monedaOrigen: 'Eur', monedaDestino: 'Bs', valor: 46.8, simbologia: 'Bs/EUR', fuente: 'Bcv', estado: 'Activo', fechaRegistro: dia(0, 8) },
	{ id: 3, monedaOrigen: 'Usd', monedaDestino: 'Eur', valor: 0.908, simbologia: 'EUR/USD', fuente: 'Manual', estado: 'Activo', fechaRegistro: dia(1) }
];

// ---------- caja / cortes ----------
const caja1 = {
	id: 1, codigo: 'CAJA-01', nombre: 'Caja 1', estado: 'Activo',
	almacenId: ALMACEN.id, almacenNombre: ALMACEN.nombre,
	terminalBancarioId: 1, terminalDescripcion: 'Punto Banesco principal',
	imprimeTicket: true, ticketAnchoMm: 80, monedaCredito: 'Usd',
	fondos: [
		{ moneda: 'Bs', cajaEfectivoId: 1, cajaEfectivoNombre: 'Gaveta Bs' },
		{ moneda: 'Usd', cajaEfectivoId: 2, cajaEfectivoNombre: 'Gaveta USD' }
	]
};
const caja2 = { ...caja1, id: 2, codigo: 'CAJA-02', nombre: 'Caja 2', terminalBancarioId: null, terminalDescripcion: null };

const aperturasX = [
	{ moneda: 'Usd', montoApertura: 50 },
	{ moneda: 'Bs', montoApertura: 300 }
];

const turno = {
	id: 11, codigo: 'X-00000011', corteZId: 7, cajaRegistradoraId: 1, cajaNombre: 'Caja 1',
	usuarioCajeroId: 3, cajeroNombre: 'Cajero Demo',
	fechaApertura: dia(0, 8), estado: 'Abierto', fechaCierre: null, usuarioCierreNombre: null,
	cantidadFacturas: 14, cantidadDevoluciones: 0, cantidadPagosCreditos: 2, cantidadCreditosNuevos: 1,
	cantidadMovimientosCajaEfectivo: 1,
	aperturas: aperturasX,
	movimientos: [
		{ id: 1, tipoMovimiento: 'Salida', descripcion: 'Pago al chino de la esquina', monto: 25, moneda: 'Usd', usuarioNombre: 'Supervisor Demo', fecha: dia(0, 11) }
	]
};

const jornada = {
	id: 7, codigo: 'Z-00000007', cajaRegistradoraId: 1, cajaNombre: 'Caja 1',
	fechaApertura: dia(0, 7), usuarioAperturaNombre: 'Demo Admin',
	estado: 'Abierto', fechaCierre: null, usuarioCierreNombre: null,
	cantidadCortesX: 1, cantidadFacturas: 14, cantidadDevoluciones: 0, cantidadPagosCreditos: 2,
	cantidadCreditosNuevos: 1, cantidadMovimientosCajaEfectivo: 1, cortesX: [turno]
};

// ---------- estado mutable del harness (flows de video) ----------
// los POSTs de apertura lo mutan; resetState() corre antes de cada flow
export const STATE = { jornadaAbierta: true, turnoAbierto: true, linkReportado: false, reporteConfirmado: false };
export function resetState() { STATE.jornadaAbierta = true; STATE.turnoAbierto = true; STATE.linkReportado = false; STATE.reporteConfirmado = false; }

const resumenCorteX = {
	codigo: 'X-00000011', estado: 'Abierto', cajaNombre: 'Caja 1', cajeroNombre: 'Cajero Demo',
	fechaApertura: dia(0, 8), fechaCierre: null, cantidadVentas: 14,
	ventasPorMoneda: [{ moneda: 'Usd', monto: 168.40 }, { moneda: 'Bs', monto: 6200 }],
	cantidadDevoluciones: 0, devolucionesPorMoneda: [],
	cantidadFiados: 1, fiadosPorMoneda: [{ moneda: 'Usd', monto: 12.50 }],
	cxpConsumidasPorMoneda: [], retencionesPorMoneda: [], debitoFiscalPorMoneda: [],
	documentosSinControl: 0, cantidadRecaudos: 2,
	pagosPorMetodo: [
		{ metodo: 'Efectivo USD', tipoMetodo: 'Efectivo', moneda: 'Usd', cantidad: 8, monto: 96.20 },
		{ metodo: 'Pago móvil', tipoMetodo: 'PagoMovil', moneda: 'Bs', cantidad: 4, monto: 4200 },
		{ metodo: 'Punto Banesco', tipoMetodo: 'Terminal', moneda: 'Bs', cantidad: 2, monto: 2000 }
	],
	efectivo: [
		{ moneda: 'Usd', apertura: 50, cobros: 96.20, entradas: 0, salidas: 25, esperado: 121.20, declarado: null, descuadre: null },
		{ moneda: 'Bs', apertura: 1500, cobros: 0, entradas: 0, salidas: 0, esperado: 1500, declarado: null, descuadre: null }
	],
	movimientos: turno.movimientos,
	turnos: [{ id: 11, codigo: 'X-00000011', cajeroNombre: 'Cajero Demo', estado: 'Abierto', cantidadVentas: 14, totalVentas: 168.40 }],
	ticketAnchoMm: 80
};

// ---------- ventas ----------
const clientes = [
	{ id: 1, codigo: 'CLI-00000001', identificacion: 'V-00000000', nombre: 'Cliente general', telefono: null, correo: null, rif: null, domicilioFiscal: null, creditosPendientes: 0 },
	{ id: 2, codigo: 'CLI-00000002', identificacion: 'V-12345678', nombre: 'María Pérez', telefono: '0414-0000000', correo: null, rif: null, domicilioFiscal: null, creditosPendientes: 1 },
	{ id: 3, codigo: 'CLI-00000003', identificacion: 'J-87654321-0', nombre: 'Bodegón La Esquina CA', telefono: null, correo: null, rif: 'J-87654321-0', domicilioFiscal: 'Av. Principal, Caracas', creditosPendientes: 0 },
	{ id: 4, codigo: 'CLI-00000004', identificacion: 'V-11223344', nombre: 'José García', telefono: '0424-0000000', correo: null, rif: null, domicilioFiscal: null, creditosPendientes: 0 }
];

const NOMBRES = ['Cliente general', 'María Pérez', 'José García', 'Bodegón La Esquina CA', 'Luisa Fernández', 'Pedro Rodríguez'];
const ventas = Array.from({ length: 22 }, (_, i) => {
	const id = 100 + i;
	const monto = +(2 + ((i * 7.37) % 38)).toFixed(2);
	const cli = i % 4 === 0 ? null : clientes[i % clientes.length];
	return {
		id,
		codigo: `VTA-${String(id).padStart(8, '0')}`,
		fechaEmision: haceMin(15 + i * 23),
		estado: 'Emitida',
		montoTotal: monto,
		moneda: i % 5 === 4 ? 'Bs' : 'Usd',
		cantidadItems: 1 + (i % 4),
		cajaNombre: 'Caja 1',
		corteXCodigo: 'X-00000011',
		clienteId: cli?.id ?? null,
		clienteNombre: cli?.nombre ?? NOMBRES[0],
		clienteIdentificacion: cli?.identificacion ?? 'V-00000000',
		emitidaOffline: i === 9,
		conflictoStock: false,
		emitirFiscal: i % 3 === 0,
		facturaEstadoFiscal: i % 3 === 0 ? 'Emitida' : null,
		facturaNumeroControl: i % 3 === 0 ? `00-00${String(i).padStart(6, '0')}` : null
	};
});

// ---------- comandas ----------
const comandaDet = (id, pid, cant, obs = null) => ({
	id, productoId: pid, productoNombre: CAT[pid - 1][0], cantidad: cant, observaciones: obs
});
const comandas = [
	{ id: 1, areaId: 1, areaNombre: AREA.nombre, codigo: 'COM-000001', fechaHoraCreacion: haceMin(4), ventaId: 121, ventaCodigo: 'VTA-00000121', nombreCliente: 'Mesa 4', estado: 'Pendiente', fechaHoraAtencion: null, usuarioAtiendeId: null, usuarioAtiendeNombre: null, fechaHoraEntrega: null, usuarioEntregaNombre: null, fechaHoraCancelacion: null, usuarioCancelacionNombre: null, motivoCancelacion: null, detalles: [comandaDet(1, 20, 2), comandaDet(2, 21, 1, 'sin cebolla')] },
	{ id: 2, areaId: 1, areaNombre: AREA.nombre, codigo: 'COM-000002', fechaHoraCreacion: haceMin(9), ventaId: 120, ventaCodigo: 'VTA-00000120', nombreCliente: 'Para llevar', estado: 'Pendiente', fechaHoraAtencion: null, usuarioAtiendeId: null, usuarioAtiendeNombre: null, fechaHoraEntrega: null, usuarioEntregaNombre: null, fechaHoraCancelacion: null, usuarioCancelacionNombre: null, motivoCancelacion: null, detalles: [comandaDet(3, 22, 2), comandaDet(4, 20, 1)] },
	{ id: 3, areaId: 1, areaNombre: AREA.nombre, codigo: 'COM-000003', fechaHoraCreacion: haceMin(14), ventaId: 119, ventaCodigo: 'VTA-00000119', nombreCliente: 'Mesa 2', estado: 'EnPreparacion', fechaHoraAtencion: haceMin(11), usuarioAtiendeId: 4, usuarioAtiendeNombre: 'Operador Cocina', fechaHoraEntrega: null, usuarioEntregaNombre: null, fechaHoraCancelacion: null, usuarioCancelacionNombre: null, motivoCancelacion: null, detalles: [comandaDet(5, 20, 3), comandaDet(6, 22, 1)] },
	{ id: 4, areaId: 1, areaNombre: AREA.nombre, codigo: 'COM-000004', fechaHoraCreacion: haceMin(26), ventaId: 118, ventaCodigo: 'VTA-00000118', nombreCliente: 'Mostrador', estado: 'ListaParaEntregar', fechaHoraAtencion: haceMin(22), usuarioAtiendeId: 4, usuarioAtiendeNombre: 'Operador Cocina', fechaHoraEntrega: null, usuarioEntregaNombre: null, fechaHoraCancelacion: null, usuarioCancelacionNombre: null, motivoCancelacion: null, detalles: [comandaDet(7, 21, 2, 'extra queso')] },
	{ id: 5, areaId: 1, areaNombre: AREA.nombre, codigo: 'COM-000005', fechaHoraCreacion: haceMin(55), ventaId: 117, ventaCodigo: 'VTA-00000117', nombreCliente: 'Mesa 7', estado: 'Entregada', fechaHoraAtencion: haceMin(50), usuarioAtiendeId: 4, usuarioAtiendeNombre: 'Operador Cocina', fechaHoraEntrega: haceMin(38), usuarioEntregaNombre: 'Operador Cocina', fechaHoraCancelacion: null, usuarioCancelacionNombre: null, motivoCancelacion: null, detalles: [comandaDet(8, 20, 2)] },
	{ id: 6, areaId: 1, areaNombre: AREA.nombre, codigo: 'COM-000006', fechaHoraCreacion: haceMin(70), ventaId: 116, ventaCodigo: 'VTA-00000116', nombreCliente: 'Para llevar', estado: 'Entregada', fechaHoraAtencion: haceMin(65), usuarioAtiendeId: 4, usuarioAtiendeNombre: 'Operador Cocina', fechaHoraEntrega: haceMin(48), usuarioEntregaNombre: 'Operador Cocina', fechaHoraCancelacion: null, usuarioCancelacionNombre: null, motivoCancelacion: null, detalles: [comandaDet(9, 21, 1), comandaDet(10, 20, 2)] }
];

function comandaEstado(id, estado) {
	const c = comandas.find((x) => x.id === id);
	if (!c) return {};
	c.estado = estado;
	if (estado === 'EnPreparacion') {
		c.fechaHoraAtencion = haceMin(0); c.usuarioAtiendeId = 4; c.usuarioAtiendeNombre = 'Operador Cocina';
	}
	if (estado === 'Entregada') {
		c.fechaHoraEntrega = haceMin(0); c.usuarioEntregaNombre = 'Operador Cocina';
	}
	return c;
}

// ---------- compras ----------
const proveedores = [
	{ id: 1, identificacion: 'J-40001111-2', razonSocial: 'Distribuidora Demo CA', tipoProveedor: 'PersonaJuridica', estado: 'Activo', diasCredito: 15, limiteCredito: 500, monedaLimiteCredito: 'Usd', ordenes: 8, cxpPendiente: [{ moneda: 'Usd', valor: 186.4 }] },
	{ id: 2, identificacion: 'J-29700555-4', razonSocial: 'Alimentos Polar', tipoProveedor: 'PersonaJuridica', estado: 'Activo', diasCredito: 30, limiteCredito: 1500, monedaLimiteCredito: 'Usd', ordenes: 5, cxpPendiente: [{ moneda: 'Usd', valor: 340 }] },
	{ id: 3, identificacion: 'V-15234567', razonSocial: 'Frutas Doña Carmen', tipoProveedor: 'PersonaNatural', estado: 'Activo', diasCredito: 0, limiteCredito: null, monedaLimiteCredito: null, ordenes: 3, cxpPendiente: [] }
];

const ordenes = [
	{ id: 1, codigo: 'OC-000001', fechaSolicitud: dia(2), proveedorId: 1, proveedorNombre: 'Distribuidora Demo CA', estado: 'RecibidoParcial', montoTotal: 186.4, moneda: 'Usd', modalidadPago: 'Credito', fechaTentativaEntrega: dia(-1), lineas: 6, recepciones: 1, cxpCodigo: 'CXP-000012', cxpEstado: 'PendientePorPago' },
	{ id: 2, codigo: 'OC-000002', fechaSolicitud: dia(1), proveedorId: 2, proveedorNombre: 'Alimentos Polar', estado: 'Solicitado', montoTotal: 340.0, moneda: 'Usd', modalidadPago: 'Credito', fechaTentativaEntrega: dia(-4), lineas: 4, recepciones: 0, cxpCodigo: null, cxpEstado: null },
	{ id: 3, codigo: 'OC-000003', fechaSolicitud: dia(8), proveedorId: 3, proveedorNombre: 'Frutas Doña Carmen', estado: 'Impactado', montoTotal: 62.5, moneda: 'Usd', modalidadPago: 'Contado', fechaTentativaEntrega: dia(7), lineas: 3, recepciones: 1, cxpCodigo: 'CXP-000008', cxpEstado: 'Pagada' },
	{ id: 4, codigo: 'OC-000004', fechaSolicitud: dia(15), proveedorId: 1, proveedorNombre: 'Distribuidora Demo CA', estado: 'Impactado', montoTotal: 214.9, moneda: 'Usd', modalidadPago: 'Credito', fechaTentativaEntrega: dia(14), lineas: 8, recepciones: 1, cxpCodigo: 'CXP-000005', cxpEstado: 'Pagada' }
];

const detOC = (id, pid, sol, rec, pu) => ({
	id, productoId: pid, productoCodigo: productos[pid - 1].codigo,
	nombreCortoProducto: productos[pid - 1].nombreCorto,
	unidadMedida: productos[pid - 1].unidadMedidaSimbolo,
	cantidadSolicitada: sol, cantidadRecibida: rec,
	valorCompraUnidad: pu, valorTotalSolicitado: +(sol * pu).toFixed(2),
	almacenId: ALMACEN.id, almacenNombre: ALMACEN.nombre,
	observacionesEntrega: null, esProductoNuevo: false,
	familiaProducto: null, unidadMedidaNombre: null
});

const orden1 = {
	id: 1, codigo: 'OC-000001', fechaSolicitud: dia(2),
	proveedorId: 1, proveedorNombre: 'Distribuidora Demo CA', proveedorIdentificacion: 'J-40001111-2',
	estado: 'RecibidoParcial', fechaTentativaEntrega: dia(-1), fechaRealEntrega: null,
	montoTotal: 186.4, moneda: 'Usd', modalidadPago: 'Credito',
	numeroFacturaNota: null, observacionesEntrega: null,
	usuarioSolicitaId: 1, usuarioSolicita: 'Demo Admin',
	cuentaPorPagarId: 12, cxpCodigo: 'CXP-000012', cxpEstado: 'PendientePorPago',
	cxpMonto: 186.4, cxpAbonado: 0, movimientoManualId: null,
	compensaciones: [], diferencias: [],
	detalles: [
		detOC(1, 1, 48, 48, 0.55),
		detOC(2, 2, 72, 72, 0.32),
		detOC(3, 3, 24, 20, 1.15),
		detOC(4, 5, 12, 12, 2.9),
		detOC(5, 9, 30, 0, 1.05),
		detOC(6, 13, 24, 0, 0.85)
	],
	recepciones: [
		{ id: 1, codigo: 'REC-000001', fechaRecepcion: dia(1, 10), estado: 'Confirmada', usuarioRecibe: 'Demo Admin', movimientoStockId: 44, lineas: 4, lineasConDiferencia: 1 }
	]
};

// ---------- conciliación ----------
const cuadresJornada = [
	{ id: 6, codigo: 'CU-000006', tipo: 'Turno', corteXId: 10, corteXCodigo: 'X-00000010', corteZId: 6, corteZCodigo: 'Z-00000006', estado: 'Cerrado', resultado: 'Verde', cajaId: 1, cajaNombre: 'Caja 1', cajeroNombre: 'Cajero Demo', fechaApertura: dia(1, 8), fechaCierre: dia(1, 20), bloqueado: false, turnosFaltantes: [], hallazgosPendientes: 0, fechaConciliacion: dia(1, 21), porLiquidar: false },
	{ id: 5, codigo: 'CU-000005', tipo: 'Turno', corteXId: 9, corteXCodigo: 'X-00000009', corteZId: 5, corteZCodigo: 'Z-00000005', estado: 'Conciliado', resultado: 'Amarillo', cajaId: 1, cajaNombre: 'Caja 1', cajeroNombre: 'Cajero Demo', fechaApertura: dia(2, 8), fechaCierre: dia(2, 20), bloqueado: false, turnosFaltantes: [], hallazgosPendientes: 1, fechaConciliacion: dia(2, 21), porLiquidar: true },
	{ id: null, codigo: null, tipo: 'Turno', corteXId: 11, corteXCodigo: 'X-00000011', corteZId: 7, corteZCodigo: 'Z-00000007', estado: null, resultado: null, cajaId: 1, cajaNombre: 'Caja 1', cajeroNombre: 'Cajero Demo', fechaApertura: dia(0, 8), fechaCierre: null, bloqueado: false, turnosFaltantes: [], hallazgosPendientes: 0, fechaConciliacion: null, porLiquidar: false },
	{ id: 4, codigo: 'CU-000004', tipo: 'Turno', corteXId: 8, corteXCodigo: 'X-00000008', corteZId: 4, corteZCodigo: 'Z-00000004', estado: 'Cerrado', resultado: 'Rojo', cajaId: 2, cajaNombre: 'Caja 2', cajeroNombre: 'Supervisor Demo', fechaApertura: dia(3, 8), fechaCierre: dia(3, 19), bloqueado: false, turnosFaltantes: [], hallazgosPendientes: 0, fechaConciliacion: dia(3, 20), porLiquidar: false },
	{ id: 3, codigo: 'CU-000003', tipo: 'Turno', corteXId: 7, corteXCodigo: 'X-00000007', corteZId: 3, corteZCodigo: 'Z-00000003', estado: 'Cerrado', resultado: 'Verde', cajaId: 1, cajaNombre: 'Caja 1', cajeroNombre: 'Cajero Demo', fechaApertura: dia(4, 8), fechaCierre: dia(4, 20), bloqueado: false, turnosFaltantes: [], hallazgosPendientes: 0, fechaConciliacion: dia(4, 21), porLiquidar: false }
];

// ---------- CxC / CxP ----------
const cxc = [
	{ id: 1, codigo: 'CXC-000021', fechaRegistro: dia(3), descripcion: 'Fiado venta VTA-00000087', estado: 'PendientePorCobro', tipoDeudor: 'Cliente', clienteId: 2, clienteNombre: 'María Pérez', proveedorId: null, proveedorNombre: null, montoTotal: 18.5, moneda: 'Usd', fechaVencimiento: dia(-4), fechaCobro: null, referencia: null, notas: null, movimientoManualId: null, movimientoCodigo: null, origen: 'Venta' },
	{ id: 2, codigo: 'CXC-000018', fechaRegistro: dia(9), descripcion: 'Fiado venta VTA-00000051', estado: 'PendientePorCobro', tipoDeudor: 'Cliente', clienteId: 4, clienteNombre: 'José García', proveedorId: null, proveedorNombre: null, montoTotal: 7.2, moneda: 'Usd', fechaVencimiento: dia(-2), fechaCobro: null, referencia: null, notas: null, movimientoManualId: null, movimientoCodigo: null, origen: 'Venta' },
	{ id: 3, codigo: 'CXC-000009', fechaRegistro: dia(20), descripcion: 'Fiado venta VTA-00000012', estado: 'Pagada', tipoDeudor: 'Cliente', clienteId: 2, clienteNombre: 'María Pérez', proveedorId: null, proveedorNombre: null, montoTotal: 12.0, moneda: 'Usd', fechaVencimiento: dia(15), fechaCobro: dia(16), referencia: null, notas: null, movimientoManualId: null, movimientoCodigo: null, origen: 'Venta' }
];

const cxp = [
	{ id: 12, codigo: 'CXP-000012', fechaRegistro: dia(1), descripcion: 'Compra OC-000001 — Distribuidora Demo CA', estado: 'PendientePorPago', tipoAcreedor: 'Proveedor', proveedorId: 1, proveedorNombre: 'Distribuidora Demo CA', clienteId: null, clienteNombre: null, pedidoProveedorId: 1, modalidadPago: 'Credito', montoTotal: 186.4, moneda: 'Usd', referencia: null, fechaPago: null, fechaVencimiento: dia(-13), notasPago: null, cuentaDesembolso: null, movimientoManualId: null, movimientoCodigo: null, montoPendiente: 186.4, montoAbonado: 0, abonos: null },
	{ id: 8, codigo: 'CXP-000008', fechaRegistro: dia(7), descripcion: 'Compra OC-000003 — Frutas Doña Carmen', estado: 'Pagada', tipoAcreedor: 'Proveedor', proveedorId: 3, proveedorNombre: 'Frutas Doña Carmen', clienteId: null, clienteNombre: null, pedidoProveedorId: 3, modalidadPago: 'Contado', montoTotal: 62.5, moneda: 'Usd', referencia: null, fechaPago: dia(7), fechaVencimiento: null, notasPago: null, cuentaDesembolso: 'Gaveta USD', movimientoManualId: 31, movimientoCodigo: 'MOV-000031', montoPendiente: 0, montoAbonado: 62.5, abonos: null },
	{ id: 5, codigo: 'CXP-000005', fechaRegistro: dia(14), descripcion: 'Compra OC-000004 — Distribuidora Demo CA', estado: 'Pagada', tipoAcreedor: 'Proveedor', proveedorId: 1, proveedorNombre: 'Distribuidora Demo CA', clienteId: null, clienteNombre: null, pedidoProveedorId: 4, modalidadPago: 'Credito', montoTotal: 214.9, moneda: 'Usd', referencia: null, fechaPago: dia(9), fechaVencimiento: null, notasPago: null, cuentaDesembolso: 'Banesco Corriente Bs', movimientoManualId: 19, movimientoCodigo: 'MOV-000019', montoPendiente: 0, montoAbonado: 214.9, abonos: null }
];

// ---------- cuadres de inventario ----------
const cuadreDetalle = (id, pid, sis, fis) => ({
	id, productoId: pid, productoCodigo: productos[pid - 1].codigo,
	productoNombre: productos[pid - 1].nombreCorto,
	unidadSimbolo: productos[pid - 1].unidadMedidaSimbolo,
	esPerecedero: productos[pid - 1].esPerecedero,
	stockSistema: sis, stockFisico: fis,
	diferencia: fis === null ? null : +(fis - sis).toFixed(2),
	valorDiferencia: fis === null ? null : +((fis - sis) * productos[pid - 1].precios[0].precioCompra).toFixed(2),
	observaciones: null, moneda: 'Usd', requiereRevision: fis !== null && fis !== sis, lotes: []
});

const cuadre1 = {
	cuadre: { id: 1, codigo: 'CIN-000001', fechaInicio: dia(0, 9), fechaFinalizacion: null, almacenId: 1, almacenNombre: 'Tienda principal', usuarioNombre: 'Demo Admin', estado: 'EnProceso', observaciones: 'conteo semanal de piso', totalProductos: 12, totalDiferencias: 2, valorDiferencias: 3.1, ajusteGenerado: false, movimientoStockId: null, inventarioRegularizadoManualmente: false, confirmadoSinDiferencias: false, motivoNoAjuste: null, fechaRegularizacion: null, totalEnmiendas: 0, reporteUrl: null },
	detalles: [
		cuadreDetalle(1, 1, 240, 240), cuadreDetalle(2, 2, 300, 298), cuadreDetalle(3, 5, 40, 40),
		cuadreDetalle(4, 6, 120, 120), cuadreDetalle(5, 9, 200, 200), cuadreDetalle(6, 10, 160, 158),
		cuadreDetalle(7, 13, 140, 140), cuadreDetalle(8, 14, 85, 85), cuadreDetalle(9, 17, 45, 45),
		cuadreDetalle(10, 18, 55, 55), cuadreDetalle(11, 20, 40, null), cuadreDetalle(12, 21, 30, null)
	],
	enmiendas: [], averias: []
};

// ---------- movimientos de finanzas ----------
const movimientos = [
	{ id: 31, codigo: 'MOV-000031', fechaRegistro: dia(7, 15), tipoOperacion: 'Egreso', concepto: 'Pago CxP Frutas Doña Carmen', monto: 62.5, analisis: null, tipoCuenta: 'efectivo', cuenta: 'Gaveta USD', moneda: 'Usd', tipoCuentaOrigen: 'efectivo', cuentaOrigen: 'Gaveta USD', monedaOrigen: 'Usd', tipoCuentaDestino: null, cuentaDestino: null, monedaDestino: null, usuarioId: 1, usuarioNombre: 'Demo Admin' },
	{ id: 19, codigo: 'MOV-000019', fechaRegistro: dia(9, 11), tipoOperacion: 'Egreso', concepto: 'Pago CxP Distribuidora Demo', monto: 214.9, analisis: null, tipoCuenta: 'bancario', cuenta: 'Banesco Corriente Bs', moneda: 'Bs', tipoCuentaOrigen: 'bancario', cuentaOrigen: 'Banesco Corriente Bs', monedaOrigen: 'Bs', tipoCuentaDestino: null, cuentaDestino: null, monedaDestino: null, usuarioId: 1, usuarioNombre: 'Demo Admin' },
	{ id: 15, codigo: 'MOV-000015', fechaRegistro: dia(10, 16), tipoOperacion: 'Ingreso', concepto: 'Cobro fiado María Pérez', monto: 12.0, analisis: null, tipoCuenta: 'efectivo', cuenta: 'Gaveta USD', moneda: 'Usd', tipoCuentaOrigen: null, cuentaOrigen: null, monedaOrigen: null, tipoCuentaDestino: 'efectivo', cuentaDestino: 'Gaveta USD', monedaDestino: 'Usd', usuarioId: 2, usuarioNombre: 'Supervisor Demo' },
	{ id: 9, codigo: 'MOV-000009', fechaRegistro: dia(12, 9), tipoOperacion: 'Transferencia', concepto: 'Retiro de gaveta a banco', monto: 450.0, analisis: null, tipoCuenta: null, cuenta: null, moneda: 'Usd', tipoCuentaOrigen: 'efectivo', cuentaOrigen: 'Gaveta USD', monedaOrigen: 'Usd', tipoCuentaDestino: 'bancario', cuentaDestino: 'Banesco Corriente Bs', monedaDestino: 'Usd', usuarioId: 1, usuarioNombre: 'Demo Admin' },
	{ id: 4, codigo: 'MOV-000004', fechaRegistro: dia(14, 10), tipoOperacion: 'Egreso', concepto: 'Gasto: bolsas y empaques', monto: 380.0, analisis: null, tipoCuenta: 'efectivo', cuenta: 'Gaveta Bs', moneda: 'Bs', tipoCuentaOrigen: 'efectivo', cuentaOrigen: 'Gaveta Bs', monedaOrigen: 'Bs', tipoCuentaDestino: null, cuentaDestino: null, monedaDestino: null, usuarioId: 3, usuarioNombre: 'Cajero Demo' }
];

const terminales = [
	{ id: 1, codigo: 'TRM-01', descripcion: 'Punto Banesco principal', bancoId: 1, bancoNombre: 'Banesco', cuentaBancoId: 1, cuentaBancoNombre: 'Corriente Bs', moneda: 'Bs', estado: 'Activo', estadoTecnico: 'Operativo', loteAbierto: { id: 42, numeroLote: '00042', numeroLoteBanco: '42' } }
];

const pagina = (items, porPagina = 25) => ({ items, total: items.length, pagina: 1, porPagina });

// ---------- tabla de fixtures por ruta ----------
// clave = path sin query; valor = json | (url, params) => json
// ---------- fiscal ----------
const impuestosFiscales = [
	{ id: 1, codigo: 'IVA16', nombre: 'IVA general', tipo: 'Iva', alicuota: 16 },
	{ id: 2, codigo: 'IVA8', nombre: 'IVA reducido', tipo: 'Iva', alicuota: 8 },
	{ id: 3, codigo: 'EXENTO', nombre: 'Exento / exonerado', tipo: 'Iva', alicuota: 0 },
	{ id: 4, codigo: 'IGTF3', nombre: 'IGTF (divisas)', tipo: 'Igtf', alicuota: 3 }
];

const imprentasCatalogo = [
	{ codigo: 'hka', nombre: 'The Factory HKA', rif: 'J-29717463-4', url: 'thefactoryhka.com.ve' },
	{ codigo: 'cg', nombre: 'CG Imprenta Digital', rif: 'J-40345227-4', url: 'cgimprentadigital.com' },
	{ codigo: 'unidigital', nombre: 'Unidigital', rif: 'J-30639427-1', url: 'unidigital.global' }
];

const fiscalDoc = (id, venta, cli, ctrl, estado, opts = {}) => ({
	id,
	codigo: `FFAC-${String(id).padStart(8, '0')}`,
	numeroControl: ctrl, numeroDocumentoFiscal: ctrl ? ctrl.replace('00-', 'A-') : null,
	proveedorFiscal: 'Hka', estadoFiscal: estado,
	fechaEmision: haceMin(20 + id * 47),
	ventaId: 100 + id, ventaCodigo: venta,
	clienteId: cli?.id ?? null, clienteNombre: cli?.nombre ?? null, clienteRif: cli?.identificacion ?? null,
	montoTotal: opts.monto ?? +(3 + id * 2.17).toFixed(2), moneda: 'Usd',
	montoIgtf: opts.igtf ?? 0, detalleError: opts.error ?? null, reimpreso: false
});

const fiscalDocumentos = [
	fiscalDoc(41, 'VTA-00000141', clientes[1], '00-00000138', 'Emitida'),
	fiscalDoc(40, 'VTA-00000140', clientes[3], '00-00000137', 'Emitida'),
	fiscalDoc(39, 'VTA-00000139', clientes[2], '00-00000136', 'Emitida', { igtf: 0.21 }),
	fiscalDoc(38, 'VTA-00000138', null, '00-00000135', 'Emitida'),
	fiscalDoc(37, 'VTA-00000137', clientes[1], '00-00000134', 'Emitida'),
	fiscalDoc(36, 'VTA-00000136', clientes[2], '00-00000133', 'Emitida'),
	fiscalDoc(35, 'VTA-00000135', null, '00-00000132', 'Emitida'),
	fiscalDoc(34, 'VTA-00000134', clientes[3], '00-00000131', 'Anulada', { error: null }),
	fiscalDoc(33, 'VTA-00000133', clientes[1], '00-00000130', 'Emitida', { igtf: 0.14 }),
	fiscalDoc(32, 'VTA-00000132', null, '00-00000129', 'Emitida')
];

const emision = (id, doc, estado, opts = {}) => ({
	id, tipoDocumento: 'Factura', documentoCodigo: doc,
	ventaCodigo: `VTA-00000${140 + id}`, clienteNombre: clientes[id % clientes.length]?.nombre ?? null,
	proveedor: 'hka', numeroDocumento: `00-000001${String(30 + id)}`,
	estado, intentos: opts.intentos ?? 1,
	ultimoIntentoUtc: haceMin(id * 9), proximoIntentoUtc: estado === 'Pendiente' || estado === 'ErrorTransitorio' ? haceMin(-2) : null,
	ultimoError: opts.error ?? null, codigoErrorProveedor: opts.error ? 'TRANSITORIO' : null,
	enviarCorreo: false, creadaEn: haceMin(10 + id * 9), emitidaEn: estado === 'Emitida' ? haceMin(8 + id * 9) : null
});

const fiscalEmisiones = [
	emision(1, 'FFAC-00000041', 'Emitida'),
	emision(2, 'FFAC-00000042', 'Pendiente', { intentos: 0 }),
	emision(3, 'FFAC-00000043', 'ErrorTransitorio', { intentos: 2, error: 'Imprenta no respondió — reintento automático' }),
	emision(4, 'FFAC-00000040', 'Emitida', { intentos: 1 }),
	emision(5, 'FFAC-00000039', 'Emitida', { intentos: 1 }),
	emision(6, 'FFAC-00000038', 'Emitida', { intentos: 3 })
];

const fiscalNotas = [
	{ id: 1, codigo: 'FNC-00000001', tipo: 'Credito', facturaCodigo: 'FFAC-00000034', facturaAfectadaControl: '00-00000131', devolucionCodigo: 'DEV-00000012', fechaEmision: dia(1, 14), clienteNombre: 'Bodegón La Esquina CA', motivo: 'Devolución de mercancía', montoTotal: 9.4, moneda: 'Usd', estadoFiscal: 'Emitida', numeroControl: '00-00000133', detalleError: null, reimpreso: false },
	{ id: 2, codigo: 'FND-00000001', tipo: 'Debito', facturaCodigo: 'FFAC-00000028', facturaAfectadaControl: '00-00000125', devolucionCodigo: null, fechaEmision: dia(6, 10), clienteNombre: 'María Pérez', motivo: 'Diferencia de precio', montoTotal: 4.2, moneda: 'Usd', estadoFiscal: 'Emitida', numeroControl: '00-00000134', detalleError: null, reimpreso: false }
];

const fiscalConfig = {
	permite: true, habilitado: true,
	rif: 'J-30445566-7', razonSocial: 'Bodega La Esquina, C.A.',
	domicilioFiscal: 'Av. Principal 45, Sector Centro, Caracas', telefono: '0212-5551234',
	agenteEspecial: true, serie: 'A',
	impuestos: impuestosFiscales,
	imprentas: [
		{ id: 1, proveedor: 'hka', habilitada: true, configurada: true, usuario: 'demo@tfhka', ultimaConexionEn: haceMin(4), ultimoError: null },
		{ id: 2, proveedor: 'cg', habilitada: false, configurada: true, usuario: 'demo@cg', ultimaConexionEn: dia(3, 9), ultimoError: null },
		{ id: 3, proveedor: 'unidigital', habilitada: false, configurada: false, usuario: null, ultimaConexionEn: null, ultimoError: null }
	],
	imprentasCatalogo
};

const fiscalResumen = {
	permite: true, habilitado: true,
	facturasMes: 138, pendientes: 2, enError: 1, sinNumeros: 0, notasMes: 4,
	debitoFiscalMes: 214.36, igtfMes: 18.92, creditoFiscalMes: 61.08
};

const fiscalDeclaracion = {
	desde: dia(30), hasta: dia(0),
	ventas: { documentos: 142, total: 1521.4, exento: 180.2, base16: 1198.6, iva16: 191.78, base8: 0, iva8: 0, iva: 191.78 },
	compras: { documentos: 9, total: 486.3, exento: 104.5, base16: 341.2, iva16: 54.59, base8: 0, iva8: 0, iva: 54.59 },
	igtfRecaudado: 21.4, retencionesIva: 12.8, retencionesIvaPendientes: 6.4, retencionesIslr: 3.1,
	netoADeclarar: 124.39
};

const fiscalCompras = pagina([
	{ id: 1, pedidoProveedorId: 1, pedidoCodigo: 'OC-000001', proveedorId: 1, proveedorNombre: 'Distribuidora Demo CA', proveedorRif: 'J-40001111-2', tipo: 'Factura', estado: 'Registrada', numeroFactura: '0001234', numeroControl: '00-0004321', fechaDocumento: dia(1), documentoAfectadoNumero: null, montoExento: 20.4, base16: 138.4, iva16: 22.14, base8: 0, iva8: 0, montoTotal: 180.94, moneda: 'Usd', observaciones: null, registradoEn: dia(1, 11) },
	{ id: 2, pedidoProveedorId: 3, pedidoCodigo: 'OC-000003', proveedorId: 3, proveedorNombre: 'Frutas Doña Carmen', proveedorRif: 'J-09876543-2', tipo: 'Factura', estado: 'Registrada', numeroFactura: '0000567', numeroControl: '00-0001122', fechaDocumento: dia(7), documentoAfectadoNumero: null, montoExento: 62.5, base16: 0, iva16: 0, base8: 0, iva8: 0, montoTotal: 62.5, moneda: 'Usd', observaciones: 'Productos exentos', registradoEn: dia(7, 12) },
	{ id: 3, pedidoProveedorId: null, pedidoCodigo: null, proveedorId: 2, proveedorNombre: 'Alimentos Polar', proveedorRif: 'J-00060094-6', tipo: 'NotaCredito', estado: 'Registrada', numeroFactura: 'NC-00088', numeroControl: '00-0002211', fechaDocumento: dia(9), documentoAfectadoNumero: '0001234', montoExento: 0, base16: 15.0, iva16: 2.4, base8: 0, iva8: 0, montoTotal: 17.4, moneda: 'Usd', observaciones: 'Devolución parcial', registradoEn: dia(9, 15) }
]);

const fiscalRetenciones = pagina([
	{ id: 1, clienteId: 3, clienteNombre: 'Bodegón La Esquina CA', clienteRif: 'J-87654321-0', cuentaPorCobrarId: 1, cuentaCodigo: 'CXC-000021', facturaId: 41, facturaCodigo: 'FFAC-00000041', numeroComprobante: '20241100001234', fechaComprobante: dia(3), periodoImpositivo: '2024-11', facturaAfectadaNumero: 'A-00000138', facturaAfectadaControl: '00-00000138', montoIvaRetenido: 12.8, montoIslrRetenido: 3.1, montoTotalRetenido: 15.9, moneda: 'Usd', estado: 'Registrada', observaciones: null, registradoEn: dia(3, 16) },
	{ id: 2, clienteId: 3, clienteNombre: 'Bodegón La Esquina CA', clienteRif: 'J-87654321-0', cuentaPorCobrarId: null, cuentaCodigo: null, facturaId: 36, facturaCodigo: 'FFAC-00000036', numeroComprobante: '20241100001187', fechaComprobante: dia(8), periodoImpositivo: '2024-11', facturaAfectadaNumero: 'A-00000133', facturaAfectadaControl: '00-00000133', montoIvaRetenido: 6.4, montoIslrRetenido: 0, montoTotalRetenido: 6.4, moneda: 'Usd', estado: 'Registrada', observaciones: 'Comprobante pendiente de recepción', registradoEn: dia(8, 10) }
]);

const fiscalContingencias = pagina([
	{ id: 1, tipo: 'Factura', numeroControlFisico: '03-00001455', documentoAfectadoNumero: null, fechaDocumento: dia(2, 11), clienteId: 1, clienteIdentificacion: 'V-00000000', clienteNombre: 'Cliente general', ventaId: 128, ventaCodigo: 'VTA-00000128', montoTotal: 8.6, baseImponible: 7.41, montoIva: 1.19, montoIgtf: 0, moneda: 'Usd', observacion: 'Emitida durante caída del servicio de la imprenta', registradoEn: dia(2, 18) }
]);

// ---------- respuesta de POST /api/ventas (emitir desde el TPV) ----------
const ventaEmitida = {
	id: 142, codigo: 'VTA-00000142', corteXId: 11, corteXCodigo: 'X-00000011', corteZId: 7, corteZCodigo: 'Z-00000007',
	cajaRegistradoraId: 1, cajaNombre: 'Caja 1', fechaEmision: haceMin(0), estado: 'Emitida',
	clienteId: 2, clienteNombre: 'María Pérez',
	usuarioDevolucionId: null, usuarioDevolucionNombre: null,
	facturaCodigo: 'FFAC-00000042', devolucionCodigo: null, devolucionMotivo: null, devoluciones: [],
	prefacturaId: null, cantidadItems: 4, cantidadPagos: 1, cantidadCreditosOtorgados: 0, cantidadCreditosRecaudados: 0,
	montoTotal: 7.8, moneda: 'Usd', emitidaOffline: false, conflictoStock: false,
	montoIgtf: 0, baseIgtf: 0, enviarFacturaCorreo: false, vueltos: [],
	detalles: [
		{ id: 1, productoId: 1, productoCodigo: 'PRD-000001', nombreProducto: 'Refresco 355ml', unidadSimbolo: 'un', cantidad: 1, precioUnitario: 0.8, descuento: 0, montoTotal: 0.8, alicuotaIva: 16, observaciones: null },
		{ id: 2, productoId: 5, productoCodigo: 'PRD-000005', nombreProducto: 'Café molido 250g', unidadSimbolo: 'un', cantidad: 1, precioUnitario: 4.5, descuento: 0, montoTotal: 4.5, alicuotaIva: 16, observaciones: null },
		{ id: 3, productoId: 20, productoCodigo: 'PRD-000020', nombreProducto: 'Empanada de queso', unidadSimbolo: 'un', cantidad: 1, precioUnitario: 1.5, descuento: 0, montoTotal: 1.5, alicuotaIva: 0, observaciones: 'Sin cebolla, bien tostada' },
		{ id: 4, productoId: 10, productoCodigo: 'PRD-000010', nombreProducto: 'Pasta spaghetti 500g', unidadSimbolo: 'un', cantidad: 1, precioUnitario: 1.0, descuento: 0, montoTotal: 1.0, alicuotaIva: 16, observaciones: null }
	],
	pagos: [
		{ id: 1, metodoPagoId: 1, metodoNombre: 'Efectivo USD', tipo: 'Efectivo', moneda: 'Usd', monto: 7.8, montoEquivalente: 7.8, referencia: null, terminalNombre: null, loteNumero: null }
	],
	totalesPorMoneda: [{ moneda: 'Usd', monto: 7.8 }]
};

// ---------- cuadre de jornada — detalle con hallazgos ----------
const cuadreJornadaDetalle = {
	id: 5, codigo: 'CU-000005', tipo: 'Turno', estado: 'Conciliado', resultado: 'Amarillo', resultadoActual: 'Amarillo', reaperturas: 0,
	corteXId: 9, corteXCodigo: 'X-00000009', corteZId: 5, corteZCodigo: 'Z-00000005',
	cajaNombre: 'Caja 1', cajeroId: 3, cajeroNombre: 'Cajero Demo',
	fechaApertura: dia(2, 8), fechaCierre: dia(2, 20),
	usuarioAbreNombre: 'Cajero Demo', usuarioConciliaNombre: 'Supervisor Demo', fechaConciliacion: dia(2, 21),
	dimensiones: [
		{ dimension: 'efectivo', resultado: 'Rojo', estado: 'Conciliado', lineas: [
			{ clave: 'usd', etiqueta: 'Efectivo USD', esperado: 412.6, declarado: 404.6, diferencia: -8, extra: null, refEstado: null },
			{ clave: 'bs', etiqueta: 'Efectivo Bs', esperado: 1830.5, declarado: 1830.5, diferencia: 0, extra: null, refEstado: null }
		] },
		{ dimension: 'terminales', resultado: 'Verde', estado: 'Conciliado', lineas: [
			{ clave: 'lote-42', etiqueta: 'Lote 00042 · Banesco', esperado: 96.2, declarado: 96.2, diferencia: 0, extra: '18 cobros', refEstado: 'Cerrado' }
		] },
		{ dimension: 'bancos', resultado: 'Verde', estado: 'Conciliado', lineas: [
			{ clave: 'pm', etiqueta: 'Pago móvil', esperado: 64.8, declarado: 64.8, diferencia: 0, extra: '6 cobros', refEstado: null },
			{ clave: 'zelle', etiqueta: 'Zelle', esperado: 22.0, declarado: 22.0, diferencia: 0, extra: '2 cobros', refEstado: null }
		] }
	],
	declaraciones: [
		{ id: 1, tipo: 'EfectivoContado', moneda: 'Usd', loteId: null, loteNumero: null, loteNumeroBanco: null, monto: 404.6, nota: 'Conteo de gaveta', usuarioNombre: 'Cajero Demo', fecha: dia(2, 20) },
		{ id: 2, tipo: 'EfectivoContado', moneda: 'Bs', loteId: null, loteNumero: null, loteNumeroBanco: null, monto: 1830.5, nota: null, usuarioNombre: 'Cajero Demo', fecha: dia(2, 20) },
		{ id: 3, tipo: 'TotalReciboLote', moneda: 'Bs', loteId: 42, loteNumero: '00042', loteNumeroBanco: '00042', monto: 96.2, nota: null, usuarioNombre: 'Cajero Demo', fecha: dia(2, 20) }
	],
	hallazgos: [
		{ id: 1, tipo: 'MontoNoCoincide', severidad: 'Advertencia', detalle: 'El cobro de la venta VTA-00000098 se registró por $12,00 y el cajero declaró $4,00 en efectivo USD.', ventaId: 198, ventaCodigo: 'VTA-00000098', loteId: null, loteNumero: null, metodoPagoId: 1, metodoNombre: 'Efectivo USD', extractoMovimientoId: null, moneda: 'Usd', monto: 8, estadoResolucion: 'Resuelto', accionTomada: 'CargoCajero', notaResolucion: 'El cajero aceptó el faltante — cargo CG-000001', usuarioResuelveNombre: 'Supervisor Demo', cargoCajeroId: 1, cargoCodigo: 'CG-000001', ventas: [{ id: 198, codigo: 'VTA-00000098' }] },
		{ id: 2, tipo: 'SinReferencia', severidad: 'Info', detalle: 'Cobro por pago móvil sin referencia bancaria asociada.', ventaId: 201, ventaCodigo: 'VTA-00000101', loteId: null, loteNumero: null, metodoPagoId: 4, metodoNombre: 'Pago móvil', extractoMovimientoId: null, moneda: 'Bs', monto: null, estadoResolucion: 'Pendiente', accionTomada: null, notaResolucion: null, usuarioResuelveNombre: null, cargoCajeroId: null, cargoCodigo: null, ventas: [{ id: 201, codigo: 'VTA-00000101' }] }
	],
	turnos: [
		{ corteXId: 9, codigo: 'X-00000009', cajeroNombre: 'Cajero Demo', cuadreId: 5, estado: 'Conciliado', resultado: 'Amarillo' }
	],
	cargos: [
		{ id: 1, codigo: 'CG-000001', cuadreJornadaId: 5, cuadreCodigo: 'CU-000005', hallazgoId: 1, usuarioId: 3, usuarioNombre: 'Cajero Demo', moneda: 'Usd', monto: 8, motivo: 'Faltante de efectivo en cuadre X-00000009', estado: 'Notificado', declaraNombre: 'Supervisor Demo', fechaDeclaracion: dia(2, 21), fechaAceptacion: null, fechaPago: null, referenciaPago: null, movimientoId: null, movimientoCodigo: null, notas: null }
	],
	compensacion: {
		neto: -8, monedaAncla: 'Usd', compensado: false, sinTasa: false,
		canales: [
			{ canal: 'Efectivo', moneda: 'Usd', diferencia: -8 },
			{ canal: 'Digitales', moneda: 'Usd', diferencia: 0 },
			{ canal: 'Puntos de venta', moneda: 'Usd', diferencia: 0 }
		],
		pares: []
	},
	liquidadoEn: null, anuladoEn: null, motivoAnulacion: null, usuarioAnulaNombre: null, reemplazadoPor: null,
	aperturas: [
		{ moneda: 'Usd', monto: 50, cajaOrigen: 'Gaveta USD' },
		{ moneda: 'Bs', monto: 400, cajaOrigen: 'Gaveta Bs' }
	]
};

// ---------- link de cobro — guardadas, checkout público y reportes ----------
const guardadas = [
	{ id: 142, codigo: 'VTA-00000142', fechaEmision: haceMin(95), estado: 'Guardada', montoTotal: 24.6, moneda: 'Usd', cantidadItems: 4, cajaNombre: 'Caja 1', corteXCodigo: 'X-00000011', clienteId: 2, clienteNombre: 'María Pérez', clienteIdentificacion: 'V-12345678', emitidaOffline: false, conflictoStock: false, emitirFiscal: false, facturaEstadoFiscal: null, facturaNumeroControl: null },
	{ id: 138, codigo: 'VTA-00000138', fechaEmision: haceMin(300), estado: 'Guardada', montoTotal: 11.4, moneda: 'Usd', cantidadItems: 2, cajaNombre: 'Caja 1', corteXCodigo: 'X-00000011', clienteId: null, clienteNombre: null, clienteIdentificacion: null, emitidaOffline: false, conflictoStock: false, emitirFiscal: false, facturaEstadoFiscal: null, facturaNumeroControl: null },
	{ id: 135, codigo: 'VTA-00000135', fechaEmision: haceMin(700), estado: 'Guardada', montoTotal: 87.2, moneda: 'Usd', cantidadItems: 6, cajaNombre: 'Caja 1', corteXCodigo: 'X-00000011', clienteId: 3, clienteNombre: 'José Ramos', clienteIdentificacion: 'V-87654321', emitidaOffline: false, conflictoStock: false, emitirFiscal: false, facturaEstadoFiscal: null, facturaNumeroControl: null }
];

// la guardada del link — coincide con el checkout público (VTA-00000142)
const ventaGuardada142 = {
	id: 142, codigo: 'VTA-00000142', estado: 'Guardada', prefacturaId: null,
	clienteId: 2, clienteNombre: 'María Pérez', moneda: 'Usd', montoTotal: 24.6,
	detalles: [
		{ tipoRenglon: 'Producto', productoId: 5, cantidad: 2, monto: 9.0, descripcion: 'Café molido 250g', observaciones: null },
		{ tipoRenglon: 'Producto', productoId: 9, cantidad: 3, monto: 4.8, descripcion: 'Arroz premium 1kg', observaciones: null },
		{ tipoRenglon: 'Producto', productoId: 10, cantidad: 6, monto: 6.0, descripcion: 'Pasta spaghetti 500g', observaciones: null },
		{ tipoRenglon: 'Producto', productoId: 11, cantidad: 2, monto: 4.8, descripcion: 'Atún en lata 170g', observaciones: null }
	],
	pagos: []
};

// el reporte del video link-cobro — el cliente lo hace desde el checkout
// y el cajero lo confirma/agrega al cobro en el cierre del flujo
// emitida desde la guardada del link — el cobro paga con el reporte
// confirmado (pago móvil Bs; sin vuelto, el monto cuadra exacto)
const ventaEmitida142 = {
	...ventaEmitida,
	cantidadItems: 4, cantidadPagos: 1,
	montoTotal: 24.6,
	detalles: [
		{ id: 1, productoId: 5, productoCodigo: 'PRD-000005', nombreProducto: 'Café molido 250g', unidadSimbolo: 'un', cantidad: 2, precioUnitario: 4.5, descuento: 0, montoTotal: 9.0, alicuotaIva: 16, observaciones: null },
		{ id: 2, productoId: 9, productoCodigo: 'PRD-000009', nombreProducto: 'Arroz premium 1kg', unidadSimbolo: 'kg', cantidad: 3, precioUnitario: 1.6, descuento: 0, montoTotal: 4.8, alicuotaIva: 16, observaciones: null },
		{ id: 3, productoId: 10, productoCodigo: 'PRD-000010', nombreProducto: 'Pasta spaghetti 500g', unidadSimbolo: 'un', cantidad: 6, precioUnitario: 1.0, descuento: 0, montoTotal: 6.0, alicuotaIva: 16, observaciones: null },
		{ id: 4, productoId: 11, productoCodigo: 'PRD-000011', nombreProducto: 'Atún en lata 170g', unidadSimbolo: 'un', cantidad: 2, precioUnitario: 2.4, descuento: 0, montoTotal: 4.8, alicuotaIva: 16, observaciones: null }
	],
	pagos: [
		{ id: 1, metodoPagoId: 4, metodoNombre: 'Pago móvil', tipo: 'Digital', moneda: 'Bs', monto: 1070.59, montoEquivalente: 24.6, referencia: '0099881122', terminalNombre: null, loteNumero: null }
	],
	totalesPorMoneda: [{ moneda: 'Usd', monto: 24.6 }]
};

const reportesVenta142 = [
	{ id: 1, metodoPagoId: 4, metodoNombre: 'Pago móvil', monto: 1070.59, moneda: 'Bs', referencia: '0099881122', fechaPagoUtc: haceMin(25), comprobanteArchivoId: null, comprobanteUrl: null, estado: 'Pendiente', comentario: null, reportadaUtc: haceMin(20) }
];

const enlaceCobro142 = { id: 7, token: 'demo-link-cobro', estado: 'Activo', creadaUtc: haceMin(90), expiraUtc: dia(-2, 12) };

// ---------- venta devuelta con ciclo fiscal completo ----------
// factura emitida por la imprenta + nota de crédito emitida — la prueba
// real del flujo venta → fiscal → devolución → NC (documento HKA)
const ventaFiscal140 = {
	...ventaEmitida,
	id: 140, codigo: 'VTA-00000140', estado: 'Devuelta',
	emitirFiscal: true,
	facturaId: 41, facturaCodigo: 'FFAC-00000041',
	facturaEstadoFiscal: 'Emitida', facturaNumeroControl: '00-00000138',
	facturaNumeroDocumentoFiscal: 'A-00000138', facturaProveedorFiscal: 'Hka',
	devolucionCodigo: 'DEV-00000005', devolucionMotivo: 'Producto equivocado',
	usuarioDevolucionId: 2, usuarioDevolucionNombre: 'Supervisor Demo',
	detalles: [
		{ id: 1, tipoRenglon: 'Producto', descripcion: 'Refresco 355ml', cantidad: 1, monto: 0.8, moneda: 'Usd' },
		{ id: 2, tipoRenglon: 'Producto', descripcion: 'Café molido 250g', cantidad: 1, monto: 4.5, moneda: 'Usd' },
		{ id: 3, tipoRenglon: 'Producto', descripcion: 'Empanada de queso', cantidad: 1, monto: 1.5, moneda: 'Usd', observaciones: 'Sin cebolla' },
		{ id: 4, tipoRenglon: 'Producto', descripcion: 'Pasta spaghetti 500g', cantidad: 1, monto: 1.0, moneda: 'Usd' }
	],
	pagos: [
		{ id: 1, tipoRenglon: 'MetodoPago', metodoPagoId: 1, metodoNombre: 'Efectivo USD', moneda: 'Usd', monto: 7.8 }
	],
	devoluciones: [{
		id: 5, codigo: 'DEV-00000005', fechaHora: haceMin(10),
		motivo: 'Producto equivocado', usuarioNombre: 'Supervisor Demo',
		tipoReintegro: 'SaldoAFavor', reintegroMoneda: null, reintegroMonto: 0,
		cxpCodigo: 'CXP-000099',
		detalles: [
			{ ventaDetalleId: 3, descripcion: 'Empanada de queso', cantidad: 1, monto: 1.5 }
		],
		notaId: 1, notaCodigo: 'FNC-00000001', notaEstadoFiscal: 'Emitida',
		notaNumeroControl: '00-00000133'
	}]
};
ventas.unshift({
	id: 140, codigo: 'VTA-00000140', fechaEmision: haceMin(40), estado: 'Devuelta',
	montoTotal: 7.8, moneda: 'Usd', cantidadItems: 4, cajaNombre: 'Caja 1',
	corteXCodigo: 'X-00000011', clienteId: 2, clienteNombre: 'María Pérez',
	clienteIdentificacion: 'V-12345678', emitidaOffline: false, conflictoStock: false,
	emitirFiscal: true, facturaEstadoFiscal: 'Emitida', facturaNumeroControl: '00-00000138'
});

// métodos a distancia del checkout — con datos de destino y monto sugerido
// (tasa 43,52 Bs/USD; en divisas el sugerido incluye el IGTF 3%)
const metodosCobroPublico = [
	{ id: 4, descripcion: 'Pago móvil', tipo: 'Digital', banco: 'Banesco', numeroCuenta: null, titular: 'Bodega La Esquina, C.A.', identificacionTitular: 'J-30445566-7', telefono: '0414-5551234', billetera: null, correo: null, identificadorPago: null, moneda: 'Bs', montoSugerido: 1070.59 },
	{ id: 5, descripcion: 'Zelle', tipo: 'Digital', banco: null, numeroCuenta: null, titular: 'La Esquina Market LLC', identificacionTitular: null, telefono: null, billetera: null, correo: 'pagos@laesquina.com', identificadorPago: null, moneda: 'Usd', montoSugerido: 25.34 },
	{ id: 6, descripcion: 'Binance USDT', tipo: 'Digital', banco: null, numeroCuenta: null, titular: null, identificacionTitular: null, telefono: null, billetera: 'laesquina@binance', correo: null, identificadorPago: 'Binance ID 881234567', moneda: 'Usd', montoSugerido: 25.34 },
	{ id: 7, descripcion: 'Transferencia Banesco', tipo: 'Bancario', banco: 'Banesco', numeroCuenta: '0134-0012-34-1234567890', titular: 'Bodega La Esquina, C.A.', identificacionTitular: 'J-30445566-7', telefono: null, billetera: null, correo: null, identificadorPago: null, moneda: 'Bs', montoSugerido: 1070.59 }
];

const detallesCobroPublico = [
	{ descripcion: 'Café molido 250g', cantidad: 2, monto: 9.0 },
	{ descripcion: 'Arroz premium 1kg', cantidad: 3, monto: 4.8 },
	{ descripcion: 'Pasta spaghetti 500g', cantidad: 6, monto: 6.0 },
	{ descripcion: 'Atún en lata 170g', cantidad: 2, monto: 4.8 }
];

const cobroPublico = {
	estado: 'activa',
	negocioNombre: 'Bodega La Esquina', negocioLogoUrl: null, negocioTelefono: '0412-5551234',
	ventaCodigo: 'VTA-00000142', fechaVentaUtc: haceMin(95), clienteNombre: 'María Pérez',
	detalles: detallesCobroPublico,
	total: 24.6, moneda: 'Usd',
	equivalentes: [
		{ moneda: 'Bs', monto: 1070.59, tasa: '43,52' },
		{ moneda: 'Eur', monto: 22.77, tasa: '47,27' }
	],
	metodos: metodosCobroPublico,
	reportes: [],
	restante: 24.6
};

// pago por partes — un reporte confirmado y otro pendiente; resta ~la mitad
const cobroPublicoPartes = {
	...cobroPublico,
	reportes: [
		{ metodoNombre: 'Pago móvil', monto: 535.3, moneda: 'Bs', referencia: '0088223344', fechaPagoUtc: haceMin(600), estado: 'Confirmado', comentario: null },
		{ metodoNombre: 'Zelle', monto: 5.0, moneda: 'Usd', referencia: 'Z-9988776655', fechaPagoUtc: haceMin(200), estado: 'Pendiente', comentario: null }
	],
	restante: 7.3
};

// ---------- soporte ----------
const soporteTickets = [
	{ id: 1, codigo: 'TKT-000001', asunto: '¿Cómo agrego un método de pago nuevo?', estado: 'Respondido', creadoPor: 'Demo Admin', creadoPorId: 1, mensajes: 3, pendienteSync: false, ultimaActividadEn: haceMin(140), creadoEn: dia(2, 9) },
	{ id: 2, codigo: 'TKT-000002', asunto: 'El punto de venta no cierra el lote', estado: 'EnProceso', creadoPor: 'Cajero Demo', creadoPorId: 3, mensajes: 2, pendienteSync: false, ultimaActividadEn: haceMin(35), creadoEn: dia(1, 15) },
	{ id: 3, codigo: 'TKT-000003', asunto: 'Duda sobre el reporte de márgenes', estado: 'Abierto', creadoPor: 'Supervisor Demo', creadoPorId: 2, mensajes: 1, pendienteSync: false, ultimaActividadEn: haceMin(50), creadoEn: dia(0, 10) }
];

const soporteDetalle = {
	id: 2, codigo: 'TKT-000002', asunto: 'El punto de venta no cierra el lote',
	estado: 'EnProceso', creadoPor: 'Cajero Demo', creadoPorId: 3, pendienteSync: false,
	creadoEn: dia(1, 15), ultimaActividadEn: haceMin(35),
	mensajes: [
		{ id: 1, origen: 'Instalacion', autorNombre: 'Cajero Demo', texto: 'Al darle cerrar lote desde el panel del turno me dice que el lote ya está cerrado, pero en el banco sigue abierto.', pendienteSync: false, creadoEn: dia(1, 15), adjuntos: [] },
		{ id: 2, origen: 'Equipo', autorNombre: 'Soporte aleru', texto: 'Revisamos el lote 00042 — el banco lo marcó liquidado pero el cierre local no se registró. Ya lo cerramos manualmente, prueba de nuevo.', pendienteSync: false, creadoEn: haceMin(35), adjuntos: [] }
	]
};


export const FIXTURES = {
	'/api/auth/me': { id: 1, codigo: 'USR-0001', nombre: 'Demo Admin', identificacion: 'demo', rol: 'Administrador' },
	'/api/configuracion': {
		id: 1, nombreNegocio: 'Bodega La Esquina', identificacionFiscal: 'J-30445566-7',
		direccion: 'Av. Principal, Caracas', telefono: '0212-5551234', monedaAnclaje: 'Usd',
		logoArchivoId: null, logoUrl: null, exigirExtractoCuadre: false, toleranciaCuadre: 1,
		colorPrimario: null, colorSecundario: null, marcaPropia: false
	},
	'/api/configuracion/publica': { nombreNegocio: 'Bodega La Esquina', logoUrl: null, colorPrimario: null, colorSecundario: null },
	'/api/plan': { estado: 'Activo', plan: 'negocio', planNombre: 'Negocio', esPrueba: false, hasta: null, emitidoEn: dia(10), error: null, modulos: ['nucleo', 'inventario', 'ventas', 'compras', 'finanzas', 'comandas', 'fiscal'], limites: {}, marcaPropia: false, permiteFiscal: true, version: '1.0.0' },
	'/api/licencia': { estado: 'Activa', plan: 'Negocio', expiraEn: dia(-30), ultimoPulsoEn: haceMin(120), ultimoErrorPulso: null, limites: {}, marcaPropia: false, permiteFiscal: true, permiteWhatsapp: true },
	'/api/licencias/estado': { estado: 'Activa', plan: 'Negocio', expiraEn: dia(-30), diasRestantes: 30, enGracia: false, permiteWhatsapp: true, permiteFacturacionFiscal: true },
	'/api/notificaciones': [],
	'/api/notificaciones/no-leidas': [],
	'/api/unidades-medida': unidades,
	'/api/familias': familias,
	'/api/almacenes': [ALMACEN],
	'/api/almacenes/paginado': pagina([ALMACEN]),
	'/api/areas-preparacion': [AREA],
	'/api/areas-preparacion/mias': [AREA],
	'/api/areas-preparacion/detalle': [{ ...AREA, operadores: [{ usuarioId: 4, nombre: 'Operador Cocina', estado: 'Activo' }] }],
	'/api/tasas-cambio': tasas,
	'/api/bancos': bancos,
	'/api/billeteras': billeteras,
	'/api/cajas-efectivo': [cajaBs, cajaUsd],
	'/api/metodos-pago': metodosPago,
	'/api/cajas-registradoras': [caja1, caja2],
	'/api/usuarios/paginado': pagina([
		{ id: 1, codigo: 'USR-0001', nombre: 'Demo Admin', telefono: null, correo: null, identificacion: 'demo', rol: 'Administrador', estado: 'Activo', creadoEn: dia(90) },
		{ id: 2, codigo: 'USR-0002', nombre: 'Supervisor Demo', telefono: null, correo: null, identificacion: 'supervisor', rol: 'Supervisor', estado: 'Activo', creadoEn: dia(80) },
		{ id: 3, codigo: 'USR-0003', nombre: 'Cajero Demo', telefono: null, correo: null, identificacion: 'cajero', rol: 'Cajero', estado: 'Activo', creadoEn: dia(70) },
		{ id: 4, codigo: 'USR-0004', nombre: 'Operador Cocina', telefono: null, correo: null, identificacion: 'cocina', rol: 'Operador', estado: 'Activo', creadoEn: dia(60) }
	]),
	'/api/usuarios/supervisores': [
		{ id: 2, identificacion: 'supervisor', nombre: 'Supervisor Demo', rol: 'Supervisor' },
		{ id: 1, identificacion: 'demo', nombre: 'Demo Admin', rol: 'Administrador' }
	],
	'/api/usuarios/verificar-supervisor': (url, metodo) => metodo === 'POST' ? { valido: true, nombre: 'Supervisor Demo' } : [],
	'/api/usuarios/3': { id: 3, codigo: 'USR-0003', nombre: 'Cajero Demo', telefono: '0414-1112233', correo: null, identificacion: 'cajero', rol: 'Cajero', estado: 'Activo', creadoEn: dia(70), ultimoAcceso: dia(0, 9) },
	'/api/usuarios/3/logs': pagina([
		{ id: 1, accion: 'Venta emitida', detalle: 'Venta VTA-0000099 · $7.80', fecha: dia(0, 10), autorNombre: 'Cajero Demo' },
		{ id: 2, accion: 'Apertura de turno', detalle: 'X-00000011 · Caja 1', fecha: dia(0, 8), autorNombre: 'Cajero Demo' }
	]),
	'/api/usuarios/3/sesiones': [
		{ id: 1, dispositivo: 'Chrome · Windows', ip: '192.168.1.20', creadaEn: dia(0, 8), ultimaActividad: dia(0, 11), activa: true }
	],
	'/api/tasas-preferenciales': [],
	'/api/clientes/creditos': [],
	'/api/cortes/jornadas': () => [{ caja: caja1, jornadaAbierta: STATE.jornadaAbierta ? jornada : null, turnoAbierto: STATE.turnoAbierto ? turno : null }],
	'/api/cortes/z/abrir': (url, metodo) => metodo === 'POST' ? (STATE.jornadaAbierta = true, jornada) : [],
	'/api/cortes/x/abrir': (url, metodo) => metodo === 'POST' ? (STATE.turnoAbierto = true, turno) : [],
	'/api/cortes/x/11/resumen': resumenCorteX,
	'/api/clientes': clientes,
	'/api/tpv/clientes': (u) => {
		const q = (u.searchParams.get('q') ?? '').toLowerCase();
		return clientes
			.filter((c) => !q || c.nombre.toLowerCase().includes(q) || c.identificacion.toLowerCase().includes(q))
			.map(({ id, codigo, identificacion, nombre, correo, creditosPendientes }) => ({ id, codigo, identificacion, nombre, correo, creditosPendientes }));
	},
	'/api/comandas/tablero': comandas,
	// transiciones de la PWA — devuelven la comanda con el estado nuevo
	'/api/comandas/1/tomar': () => comandaEstado(1, 'EnPreparacion'),
	'/api/comandas/2/tomar': () => comandaEstado(2, 'EnPreparacion'),
	'/api/comandas/1/lista': () => comandaEstado(1, 'ListaParaEntregar'),
	'/api/comandas/2/lista': () => comandaEstado(2, 'ListaParaEntregar'),
	'/api/comandas/1/entregar': () => comandaEstado(1, 'Entregada'),
	'/api/comandas/2/entregar': () => comandaEstado(2, 'Entregada'),
	'/api/comandas/1/soltar': () => comandaEstado(1, 'Pendiente'),
	'/api/comandas/2/soltar': () => comandaEstado(2, 'Pendiente'),
	'/api/compras/ordenes': ordenes,
	'/api/compras/ordenes/1': orden1,
	'/api/compras/recepciones/pendientes': [
		{ pedidoId: 1, codigoOrden: 'OC-000001', proveedor: 'Distribuidora Demo CA', estadoOrden: 'RecibidoParcial', fechaTentativaEntrega: dia(-1), moneda: 'Usd', montoTotal: 186.4, lineasPendientes: 2, unidadesSolicitadas: 210, unidadesRecibidas: 152, recepcionBorradorId: null },
		{ pedidoId: 2, codigoOrden: 'OC-000002', proveedor: 'Alimentos Polar', estadoOrden: 'Solicitado', fechaTentativaEntrega: dia(-4), moneda: 'Usd', montoTotal: 340, lineasPendientes: 4, unidadesSolicitadas: 96, unidadesRecibidas: 0, recepcionBorradorId: null }
	],
	'/api/proveedores': proveedores,
	'/api/cuadres-jornada': cuadresJornada,
	'/api/cuadres-jornada/pendientes': { cuadresAbiertos: 1, hallazgosPendientes: 1, extractosPendientes: 2, porLiquidar: 1 },
	'/api/cuadres-jornada/cargos': [
		{ id: 1, codigo: 'CRG-000001', cuadreJornadaId: 5, cuadreCodigo: 'CU-000005', hallazgoId: 3, usuarioId: 3, usuarioNombre: 'Cajero Demo', moneda: 'Usd', monto: 5.0, motivo: 'Faltante de efectivo en arqueo', estado: 'Aceptado', declaraNombre: 'Supervisor Demo', fechaDeclaracion: dia(2, 21), fechaAceptacion: dia(1, 9), fechaPago: null, referenciaPago: null, movimientoId: null, movimientoCodigo: null, notas: null }
	],
	'/api/cuadres-jornada/movimientos/pendientes': [
		{ fecha: dia(1).slice(0, 10), tipoCuenta: 'bancario', cuentaId: 1, cuentaNombre: 'Banesco Corriente Bs', cobros: 6, metodos: ['Punto de venta / tarjeta'] },
		{ fecha: dia(2).slice(0, 10), tipoCuenta: 'digital', cuentaId: 1, cuentaNombre: 'Pago móvil', cobros: 4, metodos: ['Pago móvil'] }
	],
	'/api/cuadres-jornada/movimientos': [],
	'/api/cuentas-por-cobrar': cxc,
	'/api/cuentas-por-pagar': cxp,
	'/api/cuadres/1': cuadre1,
	'/api/terminales-bancarios': terminales,
	'/api/bancos/cuentas': bancos.flatMap((b) => b.cuentas),
	'/api/billeteras/cuentas': billeteras.flatMap((b) => b.cuentas),
	'/api/inventario/movimientos/paginado': pagina([]),
	'/api/inventario/lotes/por-vencer': [],
	'/api/jobs': [
		{ id: 1, clave: 'hq-pulso', nombre: 'Pulso a aleru HQ', descripcion: 'Reporta el uso de la instalación y renueva la licencia firmada', activo: true, tipoHorario: 'Diario', intervaloMinutos: 1440, hora: '04:00', diasSemana: null, zonaHoraria: 'America/Caracas', ultimaEjecucion: haceMin(300), proximaEjecucion: haceMin(-1140), ultimoResultado: 'Exito', ultimoMensaje: 'Licencia renovada — plan Comercio', ejecutando: false, configuracion: null, parametros: [] },
		{ id: 2, clave: 'hq-soporte-sync', nombre: 'Sincronización de soporte', descripcion: 'Sube tickets pendientes y baja respuestas del HQ', activo: true, tipoHorario: 'CadaXMinutos', intervaloMinutos: 15, hora: null, diasSemana: null, zonaHoraria: 'America/Caracas', ultimaEjecucion: haceMin(9), proximaEjecucion: haceMin(-6), ultimoResultado: 'Exito', ultimoMensaje: 'Sin cambios', ejecutando: false, configuracion: null, parametros: [] },
		{ id: 3, clave: 'alertas-operativas', nombre: 'Alertas operativas', descripcion: 'Evalúa lotes por vencer, CxC/CxP vencidas, cortes sin cuadre', activo: true, tipoHorario: 'CadaXMinutos', intervaloMinutos: 30, hora: null, diasSemana: null, zonaHoraria: 'America/Caracas', ultimaEjecucion: haceMin(12), proximaEjecucion: haceMin(-18), ultimoResultado: 'Exito', ultimoMensaje: '3 alertas activas', ejecutando: false, configuracion: null, parametros: [] },
		{ id: 4, clave: 'scraper-bcv', nombre: 'Tasa oficial BCV', descripcion: 'Actualiza la tasa de cambio oficial desde el BCV', activo: true, tipoHorario: 'CadaXMinutos', intervaloMinutos: 60, hora: null, diasSemana: null, zonaHoraria: 'America/Caracas', ultimaEjecucion: haceMin(41), proximaEjecucion: haceMin(-19), ultimoResultado: 'Exito', ultimoMensaje: 'Bs 43,52/USD', ejecutando: false, configuracion: null, parametros: [] },
		{ id: 5, clave: 'notificaciones-limpieza', nombre: 'Limpieza de notificaciones', descripcion: 'Purgar alertas resueltas con más de 30 días', activo: true, tipoHorario: 'Diario', intervaloMinutos: 1440, hora: '03:30', diasSemana: null, zonaHoraria: 'America/Caracas', ultimaEjecucion: haceMin(330), proximaEjecucion: haceMin(-1110), ultimoResultado: 'Exito', ultimoMensaje: '12 resueltas depuradas', ejecutando: false, configuracion: null, parametros: [] }
	],
	'/api/jobs/hq-pulso/ejecuciones': [
		{ id: 31, jobId: 1, jobClave: 'hq-pulso', inicio: haceMin(300), fin: haceMin(300), resultado: 'Exito', mensaje: 'Licencia renovada — plan Comercio', origen: 'Programado' },
		{ id: 30, jobId: 1, jobClave: 'hq-pulso', inicio: haceMin(1740), fin: haceMin(1740), resultado: 'Exito', mensaje: 'Licencia renovada — plan Comercio', origen: 'Programado' },
		{ id: 29, jobId: 1, jobClave: 'hq-pulso', inicio: haceMin(3180), fin: haceMin(3180), resultado: 'Fallido', mensaje: 'Timeout conectando a HQ — reintentado en el siguiente ciclo', origen: 'Programado' }
	],
	'/api/impuestos': [
		{ id: 1, codigo: 'IVA16', nombre: 'IVA general', alicuota: 16, tipo: 'SobreVenta', estado: 'Activo' },
		{ id: 2, codigo: 'IVA8', nombre: 'IVA reducido', alicuota: 8, tipo: 'SobreVenta', estado: 'Activo' },
		{ id: 3, codigo: 'EXENTO', nombre: 'Exento / exonerado', alicuota: 0, tipo: 'SobreVenta', estado: 'Activo' },
		{ id: 4, codigo: 'IGTF3', nombre: 'IGTF (divisas)', alicuota: 3, tipo: 'SobrePago', estado: 'Activo' }
	],

	// ---------- con params ----------
	'/api/productos': (u) => {
		const q = u.searchParams;
		let items = productos;
		if (q.get('familiaId')) items = items.filter((p) => p.familiaId === Number(q.get('familiaId')));
		if (q.get('busqueda')) items = items.filter((p) => p.nombreCorto.toLowerCase().includes(q.get('busqueda').toLowerCase()));
		return items;
	},
	'/api/ventas': (u, method, req) => {
		if (method === 'POST') {
			const b = JSON.parse(req.postData() || '{}');
			// cobro con pago reportado → la emisión de la guardada del link
			return (b.pagos ?? []).some((p) => p.referencia === '0099881122') ? ventaEmitida142 : ventaEmitida;
		}
		return u.searchParams.get('estado') === 'Guardada' ? guardadas : ventas;
	},
	'/api/ventas/142': ventaGuardada142,
	'/api/ventas/140': ventaFiscal140,
	'/api/ventas/142/reportes': () => STATE.reporteConfirmado
		? reportesVenta142.map((r) => ({ ...r, estado: 'Confirmado' }))
		: reportesVenta142,
	'/api/ventas/142/reportes/1/confirmar': () => { STATE.reporteConfirmado = true; return { ...reportesVenta142[0], estado: 'Confirmado' }; },
	'/api/ventas/142/enlace-cobro': enlaceCobro142,
	// el checkout refleja el reporte del cliente tras el POST (video link-cobro)
	'/api/publico/cobros/demo-link-cobro': () => STATE.linkReportado
		? { ...cobroPublico,
			reportes: [{ metodoNombre: 'Pago móvil', monto: 1070.59, moneda: 'Bs', referencia: '0099881122', fechaPagoUtc: haceMin(2), estado: 'Pendiente', comentario: null }],
			restante: 0 }
		: cobroPublico,
	'/api/publico/cobros/demo-link-cobro/reportar': () => { STATE.linkReportado = true; return {}; },
	'/api/publico/cobros/demo-link-partes': cobroPublicoPartes,
	'/api/publico/cobros/demo-link-partes/reportar': {},
	'/api/ventas/totalizar': (u, method, req) => {
		const b = JSON.parse(req.postData() || '{}');
		const pagos = (b.pagos ?? []).map((p) => ({
			tipoRenglon: p.tipoRenglon, metodoPagoId: p.metodoPagoId, metodoNombre: null,
			moneda: p.moneda, monto: p.monto, aporte: p.montoAplicado ?? p.monto,
			detalleAporte: '', mensaje: null
		}));
		const recibido = pagos.reduce((s, p) => s + p.aporte, 0);
		return {
			totalVenta: b.totalVenta ?? 0, moneda: b.moneda ?? 'Usd',
			totalRecibido: recibido, totalRestante: Math.max(0, (b.totalVenta ?? 0) - recibido),
			pagos, baseIgtf: 0, montoIgtf: 0
		};
	},
	'/api/productos/paginado': (u) => {
		const q = u.searchParams;
		let items = productos;
		if (q.get('familiaId')) items = items.filter((p) => p.familiaId === Number(q.get('familiaId')));
		if (q.get('busqueda')) items = items.filter((p) => p.nombreCorto.toLowerCase().includes(q.get('busqueda').toLowerCase()));
		return { items, total: items.length, pagina: 1, porPagina: Number(q.get('porPagina')) || 25, activos: items.length };
	},
	'/api/cuadres/paginado': pagina([
		{ ...cuadre1.cuadre },
		{ id: 2, codigo: 'CIN-000002', fechaInicio: dia(7, 9), fechaFinalizacion: dia(7, 12), almacenId: 1, almacenNombre: 'Tienda principal', usuarioNombre: 'Demo Admin', estado: 'Ajustado', observaciones: null, totalProductos: 22, totalDiferencias: 3, valorDiferencias: 4.8, ajusteGenerado: true, movimientoStockId: 38, inventarioRegularizadoManualmente: false, confirmadoSinDiferencias: false, motivoNoAjuste: null, fechaRegularizacion: null, totalEnmiendas: 0, reporteUrl: null }
	]),
	'/api/finanzas/movimientos': pagina(movimientos),
	'/api/finanzas/gastos': [],
	'/api/tpv/version': { versionDatos: 'capturas-1' },
	'/api/tpv/bootstrap': {
		versionDatos: 'capturas-1',
		caja: { id: 1, codigo: 'CAJA-01', nombre: 'Caja 1', almacenId: 1, almacenNombre: 'Tienda principal', terminalBancarioId: 1, imprimeTicket: true, ticketAnchoMm: 80, fondos: [{ moneda: 'Usd' }, { moneda: 'Bs' }] },
		config: { nombreNegocio: 'Bodega La Esquina', identificacionFiscal: 'J-30445566-7', direccion: 'Av. Principal, Caracas', telefono: '0212-5551234', monedaAnclaje: 'Usd', logoUrl: null },
		familias: familias.map((f) => ({ id: f.id, nombre: f.nombre, subFamilias: [] })),
		productos: productos.map((p) => ({
			id: p.id, codigo: p.codigo, codigoBarras: p.codigoBarras, codigoRapido: p.codigoRapido,
			nombre: p.nombreCorto, familiaId: p.familiaId, subFamiliaId: null,
			unidadSimbolo: p.unidadMedidaSimbolo,
			precioVenta: p.precios[0]?.precioVenta ?? null, monedaVenta: 'Usd',
			precioVentaMayor: null, monedaVentaMayor: null, cantidadMinimaMayor: null,
			permiteVentaMayor: false, permiteCantidadesNoExactas: p.permiteCantidadesNoExactas,
			generaComandaPreparacion: p.generaComandaPreparacion, manejaStock: p.manejaStock,
			precioAbierto: !!p.precioAbierto,
			imagenUrl: null,
			stock: p.stockTotal, impuestoId: p.impuestoId, alicuotaIva: p.alicuotaIva
		})),
		metodosPago: metodosPago.map((m) => ({ id: m.id, codigo: m.codigo, descripcion: m.descripcion, tipo: m.tipo, usaTerminalBancario: m.usaTerminalBancario, moneda: m.tipo === 'Efectivo' ? (m.cajaEfectivoId === 1 ? 'Bs' : 'Usd') : null, codigoRapido: m.codigoRapido })),
		tasasPreferenciales: [],
		tasas: tasas.map((t) => ({ monedaOrigen: t.monedaOrigen, monedaDestino: t.monedaDestino, valor: t.valor })),
		terminales: [{ id: 1, codigo: 'TRM-01', descripcion: 'Punto Banesco principal', bancoNombre: 'Banesco', moneda: 'Bs', loteAbierto: 'LT-0042', loteAbiertoBanco: '00042' }],
		prefacturas: [],
		licencia: null,
		fiscal: { permiteFacturacionFiscal: true, habilitado: true, alicuotaIgtf: 3, rif: 'J-30445566-7', razonSocial: 'Bodega La Esquina, C.A.', domicilioFiscal: 'Av. Principal, Caracas' }
	},

	// ---------- fiscal ----------
	'/api/fiscal/resumen': fiscalResumen,
	'/api/fiscal/configuracion': fiscalConfig,
	'/api/fiscal/impuestos': impuestosFiscales,
	'/api/fiscal/imprentas': fiscalConfig.imprentas,
	'/api/fiscal/documentos': pagina(fiscalDocumentos),
	'/api/fiscal/documentos/41/pdf': { __archivo: 'fixtures/factura-fiscal-demo.pdf', __nombre: 'FFAC-00000041-fiscal.pdf' },
	'/api/fiscal/notas/1/pdf': { __archivo: 'fixtures/nota-credito-demo.pdf', __nombre: 'FNC-00000001-fiscal.pdf' },
	'/api/fiscal/emisiones': pagina(fiscalEmisiones),
	'/api/fiscal/notas': pagina(fiscalNotas),
	'/api/fiscal/declaracion': fiscalDeclaracion,
	'/api/fiscal/compras': fiscalCompras,
	'/api/fiscal/retenciones': fiscalRetenciones,
	'/api/fiscal/contingencias': fiscalContingencias,

	// ---------- detalles ----------
	'/api/cuadres-jornada/5': cuadreJornadaDetalle,
	'/api/cuadres-jornada/5/liquidacion': {
		puedeAplicar: true, totalEsperado: 1388.3, totalReal: 1380.3, totalAplicado: 1380.3,
		lineas: [
			{ tipoCuenta: 'CajaEfectivo', cuentaId: 2, cuentaNombre: 'Gaveta USD', etiqueta: 'Efectivo USD', moneda: 'Usd', esperado: 412.6, real: 404.6, aplicado: 404.6, estado: 'aplicada', detalle: null, metodoPagoId: null, retiroPendiente: 50, retiroCuentaId: 2 },
			{ tipoCuenta: 'CajaEfectivo', cuentaId: 1, cuentaNombre: 'Gaveta Bs', etiqueta: 'Efectivo Bs', moneda: 'Bs', esperado: 1830.5, real: 1830.5, aplicado: 1830.5, estado: 'aplicada', detalle: null, metodoPagoId: null, retiroPendiente: 400, retiroCuentaId: 1 },
			{ tipoCuenta: 'Banco', cuentaId: 1, cuentaNombre: 'Banesco Corriente Bs', etiqueta: 'Lote 00042 · Punto Banesco', moneda: 'Bs', esperado: 3850.2, real: 3850.2, aplicado: 3850.2, estado: 'aplicada', detalle: 'liquidado al banco', metodoPagoId: 3, retiroPendiente: null, retiroCuentaId: null },
			{ tipoCuenta: 'Banco', cuentaId: 1, cuentaNombre: 'Banesco Corriente Bs', etiqueta: 'Pago móvil', moneda: 'Bs', esperado: 2594.9, real: 2594.9, aplicado: 2594.9, estado: 'aplicada', detalle: null, metodoPagoId: 4, retiroPendiente: null, retiroCuentaId: null },
			{ tipoCuenta: 'Billetera', cuentaId: 1, cuentaNombre: 'Zelle comercial', etiqueta: 'Zelle', moneda: 'Usd', esperado: 22.0, real: 22.0, aplicado: 22.0, estado: 'aplicada', detalle: null, metodoPagoId: 5, retiroPendiente: null, retiroCuentaId: null }
		]
	},
	'/api/soporte': soporteTickets,
	'/api/soporte/2': soporteDetalle
};

export const USUARIO_DEMO = { id: 1, codigo: 'USR-0001', nombre: 'Demo Admin', identificacion: 'demo', rol: 'Administrador' };
export const USUARIO_OPERADOR = { id: 4, codigo: 'USR-0004', nombre: 'Operador Cocina', identificacion: 'cocina', rol: 'Operador' };
export const USUARIO_CAJERO = { id: 3, codigo: 'USR-0003', nombre: 'Cajero Demo', identificacion: 'cajero', rol: 'Cajero' };
