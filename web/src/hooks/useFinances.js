import { useState, useCallback, useEffect } from 'react';
import { supabase } from '../services/supabase/client.js';
import paymentService from '../services/finance/paymentService.js';
import moraService from '../services/finance/moraService.js';

/**
 * Custom Hook: useFinances
 * Orquesta la lógica de pagos, mora automática y recibos
 *
 * Responsabilidades:
 * - RF 10: Pagos de inscripción en línea
 * - RF 11: Pagos de mensualidad
 * - RF 12: Recibos automáticos
 * - RF 13: Mora por atraso
 * - RF 14: Planes de pago
 * - RF 15: Becas/descuentos
 *
 * @returns {Object} Métodos y estado para gestionar finanzas
 */
export const useFinances = () => {
	// Estado de cuenta
	const [accountStatus, setAccountStatus] = useState(null);
	const [transactions, setTransactions] = useState([]);
	const [currentReceipt, setCurrentReceipt] = useState(null);

	// Estado de proceso
	const [loading, setLoading] = useState(false);
	const [paymentProcessing, setPaymentProcessing] = useState(false);
	const [error, setError] = useState(null);

	// Datos para cálculo
	const [paymentCalculation, setPaymentCalculation] = useState(null);
	const [amountDue, setAmountDue] = useState(0);

	/**
	 * Obtiene el estado de cuenta del estudiante (RF 11, 23)
	 * Incluye: pagos realizados, pendientes, mora acumulada, beca
	 */
	const fetchAccountStatus = useCallback(async (studentId) => {
		try {
			setLoading(true);
			setError(null);

			const status = await paymentService.getStudentAccountStatus(studentId);
			setAccountStatus(status);

			// Obtener transacciones también
			const txns = await paymentService.getStudentTransactions(studentId, {
				estado: 'completado',
			});
			setTransactions(txns);

			return status;
		} catch (err) {
			console.error('Error obteniendo estado de cuenta:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Calcula el monto a pagar considerando mora y descuentos (RF 13, 15)
	 * Primero valida que el estudiante tenga plan asignado
	 */
	const calculatePaymentAmount = useCallback(async (
		studentId,
		concept, // 'inscripcion' | 'mensualidad'
		baseAmount,
		dueDate
	) => {
		try {
			setLoading(true);
			setError(null);

			// Obtener estado de cuenta (incluye plan y beca)
			const status = await paymentService.getStudentAccountStatus(studentId);

			if (!status.plan) {
				throw new Error('El estudiante no tiene un plan de pago asignado');
			}

			// Extraer configuración de mora
			const moraConfig = moraService.extractMoraConfig(status.plan);

			// Calcular monto final con mora + descuentos
			const calculation = moraService.calculateFinalPaymentAmount({
				baseAmount,
				dueDate,
				...moraConfig,
				scholarshipPercentage: status.scholarship,
				paymentDate: new Date(),
			});

			setPaymentCalculation(calculation);
			setAmountDue(calculation.finalAmount);

			return calculation;
		} catch (err) {
			console.error('Error calculando monto:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Procesa un pago simulado (para pruebas sin Stripe) (RF 10, 11)
	 * En producción, este sería llamado por Stripe webhook
	 *
	 * @param {Object} paymentData - { studentId, concept, baseAmount, dueDate, paymentAmount, notes }
	 * @returns {Promise<Object>} Transacción procesada
	 */
	const processPaymentSimulated = useCallback(async (paymentData) => {
		try {
			setPaymentProcessing(true);
			setError(null);

			const result = await paymentService.processPayment({
				...paymentData,
				stripeId: `SIMULATED_${Date.now()}`, // Simular ID de Stripe
			});

			// Actualizar estado local
			setTransactions(prev => [result.transactionData, ...prev]);
			setCurrentReceipt(result.receiptData);

			// Recalcular estado de cuenta
			await fetchAccountStatus(paymentData.studentId);

			return result;
		} catch (err) {
			console.error('Error procesando pago:', err);
			setError(err.message);
			throw err;
		} finally {
			setPaymentProcessing(false);
		}
	}, [fetchAccountStatus]);

	/**
	 * Procesa pago con Stripe (integración real)
	 * Llamar en webhook desde backend después de confirmación de Stripe
	 */
	const processPaymentWithStripe = useCallback(async (stripePaymentData) => {
		try {
			setPaymentProcessing(true);
			setError(null);

			const result = await paymentService.processPayment({
				...stripePaymentData,
				stripeId: stripePaymentData.stripe_charge_id, // ID de cargo de Stripe
			});

			setTransactions(prev => [result.transactionData, ...prev]);
			setCurrentReceipt(result.receiptData);

			await fetchAccountStatus(stripePaymentData.studentId);

			return result;
		} catch (err) {
			console.error('Error procesando pago Stripe:', err);
			setError(err.message);
			throw err;
		} finally {
			setPaymentProcessing(false);
		}
	}, [fetchAccountStatus]);

	/**
	 * Genera datos estructurados para recibo (RF 12)
	 * Prepara JSON listo para renderizar en componente o generar PDF
	 */
	const generateReceiptData = useCallback((receiptData) => {
		try {
			const structured = paymentService.generateReceiptData(receiptData);
			return structured;
		} catch (err) {
			console.error('Error generando recibo:', err);
			throw err;
		}
	}, []);

	/**
	 * Obtiene recibo de una transacción anterior
	 * @param {string} transactionId
	 */
	const getReceiptFromTransaction = useCallback(async (transactionId) => {
		try {
			setLoading(true);

			const transaction = await paymentService.getTransactionById(transactionId);

			const receiptData = {
				transactionId: transaction.id,
				transactionNumber: `TXN-${transaction.id.slice(0, 8).toUpperCase()}`,
				studentId: transaction.estudiante_id,
				studentName: `${transaction.estudiante.nombre} ${transaction.estudiante.apellido}`,
				concept: transaction.concepto,
				dueDate: transaction.created_at, // Ajustar según tu esquema
				paymentDate: transaction.fecha_pago,
				paymentAmount: transaction.monto_pagado,
				calculation: transaction.detalles_calculo,
				stripeId: transaction.stripe_id,
			};

			const receipt = generateReceiptData(receiptData);
			setCurrentReceipt(receipt);

			return receipt;
		} catch (err) {
			console.error('Error obteniendo recibo:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, [generateReceiptData]);

	/**
	 * Obtiene transacciones del estudiante con filtros
	 */
	const fetchTransactions = useCallback(async (studentId, filters = {}) => {
		try {
			setLoading(true);
			setError(null);

			const txns = await paymentService.getStudentTransactions(studentId, filters);
			setTransactions(txns);

			return txns;
		} catch (err) {
			console.error('Error obteniendo transacciones:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Verifica si un estudiante tiene mora (RF 13)
	 * Devuelve detalles de atraso
	 */
	const checkOverdueStatus = useCallback((dueDate) => {
		try {
			const status = moraService.calculateOverdueStatus(dueDate, new Date());
			return status;
		} catch (err) {
			console.error('Error verificando mora:', err);
			throw err;
		}
	}, []);

	/**
	 * Obtiene resumen de cuotas pendientes agrupadas por concepto
	 */
	const getPendingPaymentsSummary = useCallback(() => {
		if (!accountStatus?.pendingPayments) return [];

		const grouped = accountStatus.pendingPayments.reduce((acc, payment) => {
			const existing = acc.find(g => g.concepto === payment.concepto);
			if (existing) {
				existing.total += payment.monto_adeudado;
				existing.count += 1;
			} else {
				acc.push({
					concepto: payment.concepto,
					total: payment.monto_adeudado,
					count: 1,
					items: [payment],
				});
			}
			return acc;
		}, []);

		return grouped;
	}, [accountStatus]);

	/**
	 * Suscribe a cambios en transacciones en tiempo real
	 */
	const subscribeToTransactionChanges = useCallback((studentId, callback) => {
		const subscription = supabase
			.from('transacciones')
			.on('*', payload => {
				if (payload.new.estudiante_id === studentId) {
					callback(payload.new);
				}
			})
			.subscribe();

		return () => subscription.unsubscribe();
	}, []);

	return {
		// Estado
		accountStatus,
		transactions,
		currentReceipt,
		paymentCalculation,
		amountDue,
		loading,
		paymentProcessing,
		error,

		// Métodos - Estado
		fetchAccountStatus,
		fetchTransactions,

		// Métodos - Cálculos
		calculatePaymentAmount,
		checkOverdueStatus,

		// Métodos - Pagos
		processPaymentSimulated,
		processPaymentWithStripe,

		// Métodos - Recibos
		generateReceiptData,
		getReceiptFromTransaction,

		// Métodos - Resúmenes
		getPendingPaymentsSummary,

		// Métodos - Real-time
		subscribeToTransactionChanges,
	};
};

export default useFinances;
