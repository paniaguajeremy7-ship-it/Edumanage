import { useState, useEffect } from 'react';
import useFinances from '../hooks/useFinances.js';

/**
 * Componente: PaymentForm
 * Ejemplo completo de cómo usar useFinances
 * Implementa: RF 10, 11, 12, 13, 14, 15
 */
export const PaymentForm = ({ studentId, onPaymentSuccess }) => {
	const {
		accountStatus,
		paymentCalculation,
		amountDue,
		loading,
		paymentProcessing,
		error,
		fetchAccountStatus,
		calculatePaymentAmount,
		processPaymentSimulated,
		generateReceiptData,
		checkOverdueStatus,
		getPendingPaymentsSummary,
	} = useFinances();

	// Estado local del formulario
	const [concept, setConcept] = useState('mensualidad'); // 'inscripcion' | 'mensualidad'
	const [baseAmount, setBaseAmount] = useState(0);
	const [dueDate, setDueDate] = useState('');
	const [paymentAmount, setPaymentAmount] = useState(0);
	const [notes, setNotes] = useState('');
	const [successMessage, setSuccessMessage] = useState('');
	const [showReceipt, setShowReceipt] = useState(false);

	// Cargar estado de cuenta al montar
	useEffect(() => {
		if (studentId) {
			fetchAccountStatus(studentId);
		}
	}, [studentId, fetchAccountStatus]);

	/**
	 * Recalcular monto cuando cambia base amount, due date o concepto
	 */
	useEffect(() => {
		if (baseAmount > 0 && dueDate && studentId) {
			calculatePaymentAmount(studentId, concept, baseAmount, dueDate);
		}
	}, [baseAmount, dueDate, concept, studentId, calculatePaymentAmount]);

	/**
	 * Maneja cambio en monto de pago
	 */
	const handlePaymentAmountChange = (e) => {
		const value = parseFloat(e.target.value) || 0;
		setPaymentAmount(value);
	};

	/**
	 * Valida y procesa el pago
	 */
	const handleSubmitPayment = async (e) => {
		e.preventDefault();

		if (!studentId || !baseAmount || !dueDate) {
			alert('Por favor completa todos los campos');
			return;
		}

		try {
			const result = await processPaymentSimulated({
				studentId,
				concept,
				baseAmount,
				dueDate,
				paymentAmount,
				notes,
			});

			setSuccessMessage(
				`✓ Pago procesado exitosamente. Recibo: ${result.receiptData.transactionNumber}`
			);
			setShowReceipt(true);

			// Limpiar formulario
			setTimeout(() => {
				setBaseAmount(0);
				setDueDate('');
				setPaymentAmount(0);
				setNotes('');
				if (onPaymentSuccess) onPaymentSuccess(result);
			}, 2000);
		} catch (err) {
			alert(`Error: ${err.message}`);
		}
	};

	// Estado de atraso
	const overdueStatus = dueDate ? checkOverdueStatus(dueDate) : null;
	const pendingPaymentsSummary = getPendingPaymentsSummary();

	return (
		<div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
			<h2 className="text-3xl font-bold mb-8">Portal de Pagos</h2>

			{/* Mensajes */}
			{error && (
				<div className="mb-4 p-4 bg-red-100 text-red-700 rounded">
					{error}
				</div>
			)}

			{successMessage && (
				<div className="mb-4 p-4 bg-green-100 text-green-700 rounded">
					{successMessage}
				</div>
			)}

			{/* Estado de Cuenta */}
			{accountStatus && (
				<div className="mb-6 grid grid-cols-3 gap-4">
					<div className="p-4 bg-blue-50 rounded">
						<p className="text-sm text-gray-600">Total Pagado</p>
						<p className="text-2xl font-bold">
							${accountStatus.summary.totalPaid.toFixed(2)}
						</p>
					</div>
					<div className="p-4 bg-yellow-50 rounded">
						<p className="text-sm text-gray-600">Saldo Adeudado</p>
						<p className="text-2xl font-bold">
							${accountStatus.summary.totalPending.toFixed(2)}
						</p>
					</div>
					<div className="p-4 bg-green-50 rounded">
						<p className="text-sm text-gray-600">Estado</p>
						<p className="text-2xl font-bold">
							{accountStatus.summary.status === 'AL_DÍA' ? '✓ Al Día' : '⚠ Adeudado'}
						</p>
					</div>
				</div>
			)}

			{/* Cuotas Pendientes */}
			{pendingPaymentsSummary.length > 0 && (
				<div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded">
					<h3 className="font-semibold mb-3">Cuotas Pendientes por Concepto:</h3>
					<div className="space-y-2">
						{pendingPaymentsSummary.map((group, idx) => (
							<div key={idx} className="flex justify-between">
								<span>{group.concepto}</span>
								<span className="font-semibold">
									${group.total.toFixed(2)} ({group.count} cuota{group.count > 1 ? 's' : ''})
								</span>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Formulario de Pago */}
			<form onSubmit={handleSubmitPayment} className="space-y-6 mb-8">
				<fieldset className="space-y-4">
					<legend className="text-lg font-semibold">Información del Pago</legend>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium mb-2">Concepto</label>
							<select
								value={concept}
								onChange={(e) => setConcept(e.target.value)}
								className="w-full px-3 py-2 border rounded"
							>
								<option value="inscripcion">Cuota de Inscripción</option>
								<option value="mensualidad">Cuota de Mensualidad</option>
								<option value="matricula">Arancel de Matrícula</option>
							</select>
						</div>

						<div>
							<label className="block text-sm font-medium mb-2">Fecha de Vencimiento</label>
							<input
								type="date"
								value={dueDate}
								onChange={(e) => setDueDate(e.target.value)}
								className="w-full px-3 py-2 border rounded"
								required
							/>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium mb-2">Monto Base</label>
							<input
								type="number"
								value={baseAmount}
								onChange={(e) => setBaseAmount(parseFloat(e.target.value) || 0)}
								placeholder="0.00"
								className="w-full px-3 py-2 border rounded"
								step="0.01"
								required
							/>
						</div>

						<div>
							<label className="block text-sm font-medium mb-2">Monto a Pagar</label>
							<input
								type="number"
								value={paymentAmount}
								onChange={handlePaymentAmountChange}
								placeholder="0.00"
								className="w-full px-3 py-2 border rounded bg-gray-50"
								step="0.01"
								required
							/>
						</div>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Notas (Opcional)</label>
						<textarea
							value={notes}
							onChange={(e) => setNotes(e.target.value)}
							placeholder="Detalles adicionales..."
							className="w-full px-3 py-2 border rounded h-20"
						/>
					</div>
				</fieldset>

				{/* Desglose de Cálculo */}
				{paymentCalculation && (
					<fieldset className="space-y-3 p-4 bg-gray-50 rounded">
						<legend className="font-semibold">Desglose del Monto</legend>

						{/* Estado de atraso */}
						{overdueStatus?.isOverdue && (
							<div className="p-3 bg-red-100 text-red-800 rounded text-sm">
								⚠ Mora: {overdueStatus.daysOverdue} días de atraso
							</div>
						)}

						{/* Items */}
						<div className="space-y-2 text-sm">
							{paymentCalculation.summary.items.map((item, idx) => (
								<div key={idx} className="flex justify-between">
									<span>{item.concept}</span>
									<span className={item.type === 'discount' ? 'text-green-600' : ''}>
										${item.amount.toFixed(2)}
									</span>
								</div>
							))}
						</div>

						{/* Total */}
						<div className="border-t pt-2 flex justify-between font-bold text-lg">
							<span>Total a Pagar:</span>
							<span>${paymentCalculation.finalAmount.toFixed(2)}</span>
						</div>

						{/* Resumen */}
						{paymentCalculation.summary.description && (
							<p className="text-xs text-gray-600 italic">
								{paymentCalculation.summary.description}
							</p>
						)}
					</fieldset>
				)}

				{/* Botón de Envío */}
				<button
					type="submit"
					disabled={paymentProcessing || loading || !baseAmount || !dueDate}
					className="w-full px-4 py-3 bg-blue-600 text-white font-semibold rounded hover:bg-blue-700 disabled:bg-gray-400"
				>
					{paymentProcessing ? 'Procesando...' : 'Procesar Pago'}
				</button>
			</form>

			{/* Recibo */}
			{showReceipt && (
				<ReceiptDisplay
					receiptData={paymentCalculation}
					onClose={() => setShowReceipt(false)}
				/>
			)}

			{/* Historial de Transacciones */}
			{accountStatus?.transactions && accountStatus.transactions.length > 0 && (
				<div className="mt-8">
					<h3 className="text-xl font-semibold mb-4">Últimos Pagos</h3>
					<div className="space-y-2">
						{accountStatus.transactions.slice(0, 5).map((txn) => (
							<div key={txn.id} className="p-3 border rounded flex justify-between">
								<div>
									<p className="font-medium">{txn.concepto}</p>
									<p className="text-sm text-gray-600">
										{new Date(txn.fecha_pago).toLocaleDateString()}
									</p>
								</div>
								<div className="text-right">
									<p className="font-semibold">${txn.monto_pagado.toFixed(2)}</p>
									<p className={`text-sm ${
										txn.estado === 'completado' ? 'text-green-600' : 'text-yellow-600'
									}`}>
										{txn.estado}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>
			)}
		</div>
	);
};

/**
 * Componente auxiliar: ReceiptDisplay
 * Muestra el recibo de manera legible
 */
const ReceiptDisplay = ({ receiptData, onClose }) => {
	return (
		<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
			<div className="bg-white rounded-lg max-w-2xl w-full p-8 max-h-96 overflow-y-auto">
				<div className="text-center mb-6">
					<h2 className="text-2xl font-bold">{receiptData.summary.description}</h2>
					<p className="text-sm text-gray-600">
						Generado: {new Date().toLocaleString()}
					</p>
				</div>

				<div className="space-y-4 mb-6">
					<div>
						<p className="text-sm text-gray-600">Concepto</p>
						<p className="font-semibold">{receiptData.summary.items[0]?.concept}</p>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<p className="text-sm text-gray-600">Monto Base</p>
							<p className="font-semibold">${receiptData.baseAmount.toFixed(2)}</p>
						</div>
						{receiptData.moraAmount > 0 && (
							<div>
								<p className="text-sm text-gray-600">Mora</p>
								<p className="font-semibold text-red-600">+${receiptData.moraAmount.toFixed(2)}</p>
							</div>
						)}
						{receiptData.discountAmount > 0 && (
							<div>
								<p className="text-sm text-gray-600">Descuento</p>
								<p className="font-semibold text-green-600">-${receiptData.discountAmount.toFixed(2)}</p>
							</div>
						)}
					</div>

					<div className="border-t pt-4">
						<p className="text-sm text-gray-600">Total Pagado</p>
						<p className="text-3xl font-bold">${receiptData.finalAmount.toFixed(2)}</p>
					</div>
				</div>

				<button
					onClick={onClose}
					className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
				>
					Cerrar Recibo
				</button>
			</div>
		</div>
	);
};

export default PaymentForm;
