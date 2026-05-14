/**
 * Servicio de Pagos y Transacciones
 * Maneja inserciones, consultas y actualizaciones de transacciones en Supabase
 *
 * Responsabilidades:
 * - RF 10: Pagos de inscripción en línea
 * - RF 11: Pagos de mensualidad
 * - RF 12: Recibos automáticos
 */

import supabase from '../supabase/client.js';
import {
	calculateFinalPaymentAmount,
	extractMoraConfig,
} from './moraService.js';

/**
 * Obtiene el estado de cuenta de un estudiante
 * Incluye: pagos realizados, pagos pendientes, mora acumulada
 * @param {string} studentId - ID del estudiante
 * @returns {Promise<Object>} Estado completo de cuenta
 */
export const getStudentAccountStatus = async (studentId) => {
	try {
		// 1. Obtener datos del estudiante
		const { data: student, error: studentError } = await supabase
			.from('estudiantes')
			.select('*')
			.eq('id', studentId)
			.single();

		if (studentError) throw studentError;

		// 2. Obtener plan de pago del estudiante
		const { data: studentPlan, error: planError } = await supabase
			.from('estudiantes_planes')
			.select(`
				*,
				plan:planes_pago(*)
			`)
			.eq('estudiante_id', studentId)
			.single();

		if (planError && planError.code !== 'PGRST116') throw planError; // 116 = no rows

		// 3. Obtener todas las transacciones del estudiante
		const { data: transactions, error: transError } = await supabase
			.from('transacciones')
			.select('*')
			.eq('estudiante_id', studentId)
			.order('fecha_pago', { ascending: false });

		if (transError) throw transError;

		// 4. Obtener cuotas pendientes (si existen en tabla separada)
		const { data: pendingPayments, error: pendingError } = await supabase
			.from('cuotas_pendientes')
			.select('*')
			.eq('estudiante_id', studentId)
			.eq('estado', 'pendiente');

		if (pendingError && pendingError.code !== 'PGRST116') throw pendingError;

		// 5. Compilar estado de cuenta
		const paidAmount = transactions
			?.filter(t => t.estado === 'completado')
			.reduce((sum, t) => sum + (t.monto_pagado || 0), 0) || 0;

		const pendingAmount = pendingPayments
			?.reduce((sum, p) => sum + (p.monto_adeudado || 0), 0) || 0;

		return {
			student,
			plan: studentPlan?.plan || null,
			scholarship: studentPlan?.beca_descuento_porcentaje || 0,
			transactions: transactions || [],
			pendingPayments: pendingPayments || [],
			summary: {
				totalPaid: Math.round(paidAmount * 100) / 100,
				totalPending: Math.round(pendingAmount * 100) / 100,
				lastPaymentDate: transactions?.[0]?.fecha_pago || null,
				paymentsCount: transactions?.length || 0,
				status: pendingAmount > 0 ? 'ADEUDADO' : 'AL_DÍA',
			},
		};
	} catch (error) {
		console.error('Error obteniendo estado de cuenta:', error);
		throw new Error(`No se pudo obtener estado de cuenta: ${error.message}`);
	}
};

/**
 * Procesa un pago (inserta transacción y actualiza estados)
 * Flujo atómico:
 * 1. Calcula monto final con mora y descuentos
 * 2. Valida el monto
 * 3. Inserta transacción
 * 4. Marca cuota como pagada
 * 5. Retorna datos para recibo
 *
 * @param {Object} paymentData - Datos del pago
 * @returns {Promise<Object>} Resultado con transactionId y reciboDatos
 */
export const processPayment = async (paymentData) => {
	const {
		studentId,
		concept, // 'inscripcion' | 'mensualidad'
		baseAmount,
		dueDate,
		paymentAmount,
		stripeId = null, // ID de transacción de Stripe
		notes = '',
	} = paymentData;

	try {
		// 1. Obtener configuración de mora del plan
		const accountStatus = await getStudentAccountStatus(studentId);
		if (!accountStatus.plan) {
			throw new Error('El estudiante no tiene un plan de pago asignado');
		}

		const moraConfig = extractMoraConfig(accountStatus.plan);

		// 2. Calcular monto final con mora y descuentos
		const paymentCalculation = calculateFinalPaymentAmount({
			baseAmount,
			dueDate,
			...moraConfig,
			scholarshipPercentage: accountStatus.scholarship,
			paymentDate: new Date(),
		});

		// 3. Validar monto pagado
		const validation = validatePaymentAmount(
			paymentAmount,
			paymentCalculation.finalAmount,
			0.01 // Tolerancia de $0.01
		);

		if (!validation.isValid && validation.status === 'INSUFFICIENT') {
			throw new Error(
				`Pago insuficiente. Se requieren $${paymentCalculation.finalAmount}, se enviaron $${paymentAmount}`
			);
		}

		// 4. Insertar transacción en Supabase
		const { data: transaction, error: transError } = await supabase
			.from('transacciones')
			.insert([
				{
					estudiante_id: studentId,
					monto_pagado: paymentAmount,
					concepto,
					estado: 'completado',
					stripe_id: stripeId,
					notas: notes,
					fecha_pago: new Date().toISOString(),
					mora_aplicada: paymentCalculation.moraAmount,
					descuento_aplicado: paymentCalculation.discountAmount,
					detalles_calculo: paymentCalculation, // Guardar completo para auditoría
				},
			])
			.select('*')
			.single();

		if (transError) throw transError;

		// 5. Actualizar cuota pendiente a "pagada" (si existe tabla separada)
		if (concept === 'mensualidad') {
			await supabase
				.from('cuotas_pendientes')
				.update({ estado: 'pagada', fecha_pago: new Date().toISOString() })
				.eq('estudiante_id', studentId)
				.eq('estado', 'pendiente')
				.limit(1); // Pagar la más antigua primero
		}

		// 6. Generar datos para recibo
		const receiptData = {
			transactionId: transaction.id,
			transactionNumber: `TXN-${transaction.id.slice(0, 8).toUpperCase()}`,
			studentId,
			studentName: accountStatus.student.nombre + ' ' + accountStatus.student.apellido,
			concept,
			dueDate: new Date(dueDate),
			paymentDate: new Date(),
			paymentAmount,
			calculation: paymentCalculation,
			stripeId,
		};

		return {
			success: true,
			transactionId: transaction.id,
			transactionData: transaction,
			receiptData,
			message: 'Pago procesado correctamente',
		};
	} catch (error) {
		console.error('Error procesando pago:', error);
		throw error;
	}
};

/**
 * Obtiene todas las transacciones de un estudiante con filtros opcionales
 * @param {string} studentId
 * @param {Object} filters - { concepto, estado, dateFrom, dateTo }
 * @returns {Promise<Array>}
 */
export const getStudentTransactions = async (studentId, filters = {}) => {
	try {
		let query = supabase
			.from('transacciones')
			.select('*')
			.eq('estudiante_id', studentId);

		// Aplicar filtros
		if (filters.concepto) {
			query = query.eq('concepto', filters.concepto);
		}
		if (filters.estado) {
			query = query.eq('estado', filters.estado);
		}
		if (filters.dateFrom) {
			query = query.gte('fecha_pago', new Date(filters.dateFrom).toISOString());
		}
		if (filters.dateTo) {
			query = query.lte('fecha_pago', new Date(filters.dateTo).toISOString());
		}

		const { data, error } = await query.order('fecha_pago', { ascending: false });

		if (error) throw error;
		return data || [];
	} catch (error) {
		console.error('Error obteniendo transacciones:', error);
		throw error;
	}
};

/**
 * Obtiene una transacción específica por ID
 * @param {string} transactionId
 * @returns {Promise<Object>}
 */
export const getTransactionById = async (transactionId) => {
	try {
		const { data, error } = await supabase
			.from('transacciones')
			.select(`
				*,
				estudiante:estudiantes(*)
			`)
			.eq('id', transactionId)
			.single();

		if (error) throw error;
		return data;
	} catch (error) {
		console.error('Error obteniendo transacción:', error);
		throw error;
	}
};

/**
 * Prepara datos estructurados para generar recibo (PDF o HTML)
 * @param {Object} receiptData - Datos del recibo
 * @returns {Object} Estructura lista para renderizar/generar PDF
 */
export const generateReceiptData = (receiptData) => {
	const { calculation, concept } = receiptData;

	return {
		// Encabezado
		header: {
			title: 'RECIBO DE PAGO',
			receiptNumber: receiptData.transactionNumber,
			issueDate: receiptData.paymentDate,
		},

		// Datos del estudiante
		student: {
			name: receiptData.studentName,
			id: receiptData.studentId,
		},

		// Concepto y fechas
		payment: {
			concept: getConceptLabel(concept),
			dueDate: receiptData.dueDate,
			paymentDate: receiptData.paymentDate,
			daysOverdue: calculation.daysOverdue,
		},

		// Desglose financiero
		breakdown: {
			items: calculation.summary.items,
			baseAmount: calculation.baseAmount,
			moraAmount: calculation.moraAmount,
			discountAmount: calculation.discountAmount,
			subtotalAmount: calculation.subtotalAmount,
			finalAmount: calculation.finalAmount,
			amountPaid: receiptData.paymentAmount,
		},

		// Observaciones
		notes: {
			summary: calculation.summary.description,
			overdue: calculation.isOverdue
				? `Pagado con ${calculation.daysOverdue} días de atraso`
				: 'Pagado a tiempo',
			hasScholarship: calculation.hasScholarship
				? 'Se aplicó beca/descuento'
				: '',
		},

		// Metadata para trazabilidad
		metadata: {
			transactionId: receiptData.transactionId,
			stripeId: receiptData.stripeId || 'N/A',
			system: 'EduManage v1.0',
		},

		// Pie de página
		footer: {
			generatedAt: new Date().toISOString(),
			validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 días
			supportEmail: 'soporte@edumanage.local',
		},
	};
};

/**
 * Obtiene la etiqueta legible del concepto de pago
 * @private
 */
const getConceptLabel = (concept) => {
	const labels = {
		'inscripcion': 'Cuota de Inscripción',
		'mensualidad': 'Cuota de Mensualidad',
		'matricula': 'Arancel de Matrícula',
		'otro': 'Otro Concepto',
	};
	return labels[concept] || 'Concepto Desconocido';
};

export default {
	getStudentAccountStatus,
	processPayment,
	getStudentTransactions,
	getTransactionById,
	generateReceiptData,
};
