/**
 * Servicio de Cálculo de Mora
 * Maneja todo el cálculo automático de atrasos, descuentos y montos finales
 *
 * Responsabilidades:
 * - RF 13: Mora por atraso
 * - RF 14: Planes de pago
 * - RF 15: Becas/descuentos
 *
 * Principios:
 * - Funciones puras (sin efectos secundarios)
 * - Cálculos precisos con decimales
 * - Auditoría de cálculos para compliance
 */

/**
 * Calcula si existe mora basada en fecha de vencimiento
 * @param {Date|string} dueDate - Fecha de vencimiento
 * @param {Date|string} [paymentDate=today] - Fecha de cálculo (por defecto hoy)
 * @returns {Object} { isOverdue: boolean, daysOverdue: number, overdueSince: Date }
 */
export const calculateOverdueStatus = (dueDate, paymentDate = new Date()) => {
	const due = new Date(dueDate);
	const payment = new Date(paymentDate);

	// Limpiar horas para comparación exacta de fechas
	due.setHours(0, 0, 0, 0);
	payment.setHours(0, 0, 0, 0);

	const daysOverdue = Math.floor((payment - due) / (1000 * 60 * 60 * 24));
	const isOverdue = daysOverdue > 0;

	return {
		isOverdue,
		daysOverdue: Math.max(0, daysOverdue),
		overdueSince: isOverdue ? due : null,
		calculatedAt: new Date(),
	};
};

/**
 * Calcula el cargo por mora (interes simple diario)
 * Fórmula: mora = capital * porcentaje_diario * días_atraso
 *
 * @param {number} baseAmount - Monto base sin mora
 * @param {number} dailyPercentage - Porcentaje de mora diario (ej: 0.5 = 0.5% diario)
 * @param {number} daysOverdue - Días de atraso
 * @param {Object} [options={}] - Configuración
 * @param {number} [options.maxMoraPercentage=50] - Límite máximo de mora (% del monto base)
 * @returns {Object} { moraAmount: number, isLimited: boolean, dailyRate: number }
 */
export const calculateMoraCharge = (
	baseAmount,
	dailyPercentage,
	daysOverdue,
	options = {}
) => {
	const { maxMoraPercentage = 50 } = options;

	// Validación de entrada
	if (baseAmount < 0 || dailyPercentage < 0 || daysOverdue < 0) {
		throw new Error('Los montos y porcentajes no pueden ser negativos');
	}

	// Cálculo de mora
	const dailyRate = dailyPercentage / 100;
	const moraAmount = baseAmount * dailyRate * daysOverdue;

	// Aplicar límite máximo de mora
	const maxMora = baseAmount * (maxMoraPercentage / 100);
	const isLimited = moraAmount > maxMora;
	const finalMoraAmount = Math.min(moraAmount, maxMora);

	return {
		moraAmount: Math.round(finalMoraAmount * 100) / 100, // Redondear a 2 decimales
		isLimited,
		dailyRate,
		daysApplied: daysOverdue,
		calculatedAt: new Date(),
		auditTrail: {
			baseAmount,
			dailyPercentage,
			daysOverdue,
			maxMoraPercentage,
		},
	};
};

/**
 * Calcula descuento por beca o promoción
 * @param {number} baseAmount - Monto base
 * @param {number} discountPercentage - Porcentaje de descuento (ej: 25 = 25%)
 * @param {Object} [options={}]
 * @param {number} [options.minAmount=0] - Monto mínimo a cobrar después del descuento
 * @returns {Object} { discountAmount: number, finalAmount: number }
 */
export const calculateScholarshipDiscount = (
	baseAmount,
	discountPercentage,
	options = {}
) => {
	const { minAmount = 0 } = options;

	if (discountPercentage < 0 || discountPercentage > 100) {
		throw new Error('El porcentaje de descuento debe estar entre 0 y 100');
	}

	const discountAmount = Math.round((baseAmount * discountPercentage) / 100 * 100) / 100;
	const finalAmount = Math.max(baseAmount - discountAmount, minAmount);

	return {
		originalAmount: baseAmount,
		discountPercentage,
		discountAmount,
		finalAmount,
		calculatedAt: new Date(),
	};
};

/**
 * Calcula el monto total a pagar considerando mora y descuentos (FUNCIÓN PRINCIPAL)
 * Orden de cálculos:
 * 1. Validar si hay atraso
 * 2. Calcular mora si es necesario
 * 3. Aplicar descuentos (becas)
 * 4. Retornar monto final con desglose completo
 *
 * @param {Object} paymentData - Objeto con datos del pago
 * @param {number} paymentData.baseAmount - Monto original (ej: mensualidad)
 * @param {Date|string} paymentData.dueDate - Fecha de vencimiento
 * @param {number} paymentData.dailyMoraPercentage - % mora diario (ej: 0.5)
 * @param {number} [paymentData.scholarshipPercentage=0] - % de beca
 * @param {Object} [paymentData.moraOptions={}] - Opciones para cálculo de mora
 * @returns {Object} Desglose completo del pago
 */
export const calculateFinalPaymentAmount = (paymentData) => {
	const {
		baseAmount,
		dueDate,
		dailyMoraPercentage,
		scholarshipPercentage = 0,
		moraOptions = {},
		paymentDate = new Date(),
	} = paymentData;

	// Validar entrada
	if (!baseAmount || baseAmount <= 0) {
		throw new Error('El monto base debe ser mayor a 0');
	}

	if (!dueDate) {
		throw new Error('La fecha de vencimiento es requerida');
	}

	// 1. Verificar atraso
	const overdueStatus = calculateOverdueStatus(dueDate, paymentDate);

	// 2. Calcular mora si hay atraso
	let moraAmount = 0;
	let moraDetails = null;

	if (overdueStatus.isOverdue) {
		moraDetails = calculateMoraCharge(
			baseAmount,
			dailyMoraPercentage,
			overdueStatus.daysOverdue,
			moraOptions
		);
		moraAmount = moraDetails.moraAmount;
	}

	// 3. Monto subtotal (base + mora)
	const subtotalAmount = baseAmount + moraAmount;

	// 4. Aplicar descuentos (beca)
	let discountDetails = null;
	let discountAmount = 0;

	if (scholarshipPercentage > 0) {
		discountDetails = calculateScholarshipDiscount(
			subtotalAmount,
			scholarshipPercentage
		);
		discountAmount = discountDetails.discountAmount;
	}

	// 5. Monto final
	const finalAmount = subtotalAmount - discountAmount;

	// Retornar desglose completo
	return {
		// Montos
		baseAmount,
		moraAmount: Math.round(moraAmount * 100) / 100,
		discountAmount: Math.round(discountAmount * 100) / 100,
		subtotalAmount: Math.round(subtotalAmount * 100) / 100,
		finalAmount: Math.round(finalAmount * 100) / 100,

		// Estados
		isOverdue: overdueStatus.isOverdue,
		daysOverdue: overdueStatus.daysOverdue,
		hasScholarship: scholarshipPercentage > 0,

		// Detalles para auditoría
		overdueDetails: overdueStatus,
		moraDetails,
		discountDetails,

		// Metadata
		calculatedAt: new Date(),
		paymentDate,
		dueDate: new Date(dueDate),

		// Para recibo
		summary: {
			description: generatePaymentSummary(overdueStatus, moraDetails, discountDetails),
			items: generatePaymentItems(baseAmount, moraAmount, discountAmount),
		},
	};
};

/**
 * Genera resumen textual del cálculo (para recibos/reportes)
 * @private
 */
const generatePaymentSummary = (overdueStatus, moraDetails, discountDetails) => {
	const parts = [];

	if (overdueStatus.isOverdue && moraDetails) {
		parts.push(
			`Mora: ${overdueStatus.daysOverdue} días de atraso @ ${moraDetails.dailyRate * 100}% diario`
		);
	}

	if (discountDetails && discountDetails.discountPercentage > 0) {
		parts.push(`Beca/Descuento: ${discountDetails.discountPercentage}%`);
	}

	return parts.length > 0 ? parts.join(' | ') : 'Pago sin mora ni descuentos';
};

/**
 * Genera items desglosados para recibo
 * @private
 */
const generatePaymentItems = (baseAmount, moraAmount, discountAmount) => {
	const items = [
		{ concept: 'Monto Base', amount: baseAmount, type: 'charge' },
	];

	if (moraAmount > 0) {
		items.push({
			concept: 'Cargo por Mora',
			amount: moraAmount,
			type: 'charge',
		});
	}

	if (discountAmount > 0) {
		items.push({
			concept: 'Descuento/Beca',
			amount: -discountAmount,
			type: 'discount',
		});
	}

	return items;
};

/**
 * Valida si un pago cubre el monto adeudado
 * @param {number} paymentAmount - Monto que va a pagar
 * @param {number} amountDue - Monto adeudado
 * @param {number} [tolerance=0] - Tolerancia en diferencia (ej: 1 = $1)
 * @returns {Object} { isValid: boolean, difference: number, status: string }
 */
export const validatePaymentAmount = (paymentAmount, amountDue, tolerance = 0.01) => {
	const difference = paymentAmount - amountDue;
	const isValid = Math.abs(difference) <= tolerance;

	let status = 'PENDING';
	if (isValid) status = 'COMPLETE';
	if (difference < 0) status = 'INSUFFICIENT';
	if (difference > tolerance) status = 'OVERPAYMENT';

	return {
		isValid,
		difference: Math.round(difference * 100) / 100,
		status,
		message: `Pago ${status === 'COMPLETE' ? 'completo' : status === 'INSUFFICIENT' ? 'insuficiente' : 'con excedente'}`,
	};
};

/**
 * Obtiene configuración de mora del plan de pago
 * @param {Object} paymentPlan - Objeto del plan
 * @returns {Object} Configuración normalizad para cálculos
 */
export const extractMoraConfig = (paymentPlan) => {
	return {
		dailyMoraPercentage: paymentPlan.porcentaje_mora || 0.5,
		maxMoraPercentage: paymentPlan.mora_maxima_porcentaje || 50,
		moraOptions: {
			maxMoraPercentage: paymentPlan.mora_maxima_porcentaje || 50,
		},
	};
};

export default {
	calculateOverdueStatus,
	calculateMoraCharge,
	calculateScholarshipDiscount,
	calculateFinalPaymentAmount,
	validatePaymentAmount,
	extractMoraConfig,
};
