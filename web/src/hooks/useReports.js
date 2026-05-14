import { useState, useCallback } from 'react';
import ReportService from '../services/reports/reportService.js';
import ExportService from '../services/reports/exportService.js';
import NotificationService from '../services/notifications/notificationService.js';

/**
 * Custom Hook: useReports
 * Orquesta la generación de reportes, exportación y notificaciones
 *
 * Responsabilidades:
 * - RF 16: Reporte de pagos por curso
 * - RF 17: Reporte de morosidad
 * - RF 18: Notificaciones por vencimiento
 * - RF 19: Exportación de matrícula
 * - RF 20: Exportación contable
 * - RF 24: Integración con asistencia/calificaciones
 *
 * @returns {Object} Métodos y estado para gestionar reportes
 */
export const useReports = () => {
	// Estado de reportes
	const [reportePagos, setReportePagos] = useState(null);
	const [reporteMorosidad, setReporteMorosidad] = useState(null);
	const [reporteMatricula, setReporteMatricula] = useState(null);
	const [reporteContable, setReporteContable] = useState(null);
	const [reporteAcademico, setReporteAcademico] = useState(null);

	// Estado de proceso
	const [loading, setLoading] = useState(false);
	const [exporting, setExporting] = useState(false);
	const [error, setError] = useState(null);
	const [successMessage, setSuccessMessage] = useState(null);

	/**
	 * Genera reporte de pagos por curso (RF 16)
	 */
	const fetchReportePagos = useCallback(async (filters = {}) => {
		try {
			setLoading(true);
			setError(null);

			const reporte = await ReportService.getReportePagosPorCurso(filters);
			setReportePagos(reporte);

			return reporte;
		} catch (err) {
			console.error('Error en reporte de pagos:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Genera reporte de morosidad (RF 17)
	 */
	const fetchReporteMorosidad = useCallback(async (filters = {}) => {
		try {
			setLoading(true);
			setError(null);

			const reporte = await ReportService.getReporteMorosidad(filters);
			setReporteMorosidad(reporte);

			return reporte;
		} catch (err) {
			console.error('Error en reporte de morosidad:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Genera reporte de matrícula (RF 19)
	 */
	const fetchReporteMatricula = useCallback(async (filters = {}) => {
		try {
			setLoading(true);
			setError(null);

			const reporte = await ReportService.getReporteMatricula(filters);
			setReporteMatricula(reporte);

			return reporte;
		} catch (err) {
			console.error('Error en reporte de matrícula:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Genera reporte contable (RF 20)
	 */
	const fetchReporteContable = useCallback(async (filters = {}) => {
		try {
			setLoading(true);
			setError(null);

			const reporte = await ReportService.getReporteContable(filters);
			setReporteContable(reporte);

			return reporte;
		} catch (err) {
			console.error('Error en reporte contable:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Obtiene datos académicos del estudiante (RF 24)
	 */
	const fetchReporteAcademico = useCallback(async (studentId, periodoId) => {
		try {
			setLoading(true);
			setError(null);

			const reporte = await ReportService.getReporteAcademico(studentId, periodoId);
			setReporteAcademico(reporte);

			return reporte;
		} catch (err) {
			console.error('Error en reporte académico:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Exporta reporte a CSV (RF 19, 20)
	 */
	const exportToCSV = useCallback((data, fileName) => {
		try {
			setExporting(true);
			setError(null);

			ExportService.exportToCSV(data, fileName, {
				delimiter: ',',
				includeHeaders: true,
			});

			setSuccessMessage(`Archivo ${fileName}.csv descargado exitosamente`);
			setTimeout(() => setSuccessMessage(null), 3000);
		} catch (err) {
			console.error('Error exportando CSV:', err);
			setError(err.message);
		} finally {
			setExporting(false);
		}
	}, []);

	/**
	 * Exporta reporte a Excel (RF 19, 20)
	 */
	const exportToExcel = useCallback((data, fileName) => {
		try {
			setExporting(true);
			setError(null);

			// Fallback a CSV si no tiene SheetJS
			if (typeof window !== 'undefined' && window.XLSX) {
				ExportService.exportToExcel(data, fileName);
			} else {
				ExportService.exportToCSV(data, fileName);
				console.warn('SheetJS no disponible. Exportado como CSV.');
			}

			setSuccessMessage(`Archivo ${fileName}.xlsx descargado exitosamente`);
			setTimeout(() => setSuccessMessage(null), 3000);
		} catch (err) {
			console.error('Error exportando Excel:', err);
			setError(err.message);
		} finally {
			setExporting(false);
		}
	}, []);

	/**
	 * Exporta a JSON (para sincronización)
	 */
	const exportToJSON = useCallback((data, metadata, fileName) => {
		try {
			setExporting(true);
			setError(null);

			ExportService.exportToJSON(data, metadata, fileName);

			setSuccessMessage(`Archivo ${fileName}.json descargado`);
			setTimeout(() => setSuccessMessage(null), 3000);
		} catch (err) {
			console.error('Error exportando JSON:', err);
			setError(err.message);
		} finally {
			setExporting(false);
		}
	}, []);

	/**
	 * Exporta a PDF
	 */
	const exportToPDF = useCallback((data, title, fileName) => {
		try {
			setExporting(true);
			setError(null);

			ExportService.exportToPDF(data, title, fileName);

			setSuccessMessage(`PDF ${fileName}.pdf descargado`);
			setTimeout(() => setSuccessMessage(null), 3000);
		} catch (err) {
			console.error('Error exportando PDF:', err);
			setError(err.message);
		} finally {
			setExporting(false);
		}
	}, []);

	/**
	 * Genera reporte HTML para previsualización
	 */
	const generateHTMLReport = useCallback((data, title) => {
		try {
			const html = ExportService.generateHTMLReport(data, title);
			return html;
		} catch (err) {
			console.error('Error generando HTML:', err);
			throw err;
		}
	}, []);

	/**
	 * Envía alerta de vencimiento (RF 18)
	 */
	const enviarAlertaVencimiento = useCallback(async (alertData) => {
		try {
			setLoading(true);
			setError(null);

			const result = await NotificationService.enviarAlertaVencimiento(alertData);

			setSuccessMessage(`Alerta enviada a ${alertData.emailPadre}`);
			setTimeout(() => setSuccessMessage(null), 3000);

			return result;
		} catch (err) {
			console.error('Error enviando alerta:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Envía recibo de pago por email
	 */
	const enviarReciboPago = useCallback(async (receiptData) => {
		try {
			setLoading(true);
			setError(null);

			const result = await NotificationService.enviarReciboPago(receiptData);

			setSuccessMessage(`Recibo enviado a ${receiptData.emailPadre}`);
			setTimeout(() => setSuccessMessage(null), 3000);

			return result;
		} catch (err) {
			console.error('Error enviando recibo:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Guarda una notificación en el sistema
	 */
	const guardarNotificacion = useCallback(async (notificationData) => {
		try {
			const result = await NotificationService.guardarNotificacionSistema(notificationData);
			return result;
		} catch (err) {
			console.error('Error guardando notificación:', err);
			throw err;
		}
	}, []);

	/**
	 * Obtiene notificaciones no leídas del usuario
	 */
	const fetchNotificacionesNoLeidas = useCallback(async (usuarioId, limit = 10) => {
		try {
			const notificaciones = await NotificationService.getNotificacionesNoLeidas(usuarioId, limit);
			return notificaciones;
		} catch (err) {
			console.error('Error obteniendo notificaciones:', err);
			throw err;
		}
	}, []);

	/**
	 * Marca una notificación como leída
	 */
	const marcarNotificacionComoLeida = useCallback(async (notificationId) => {
		try {
			await NotificationService.marcarComoLeida(notificationId);
			setSuccessMessage('Notificación marcada como leída');
			setTimeout(() => setSuccessMessage(null), 2000);
		} catch (err) {
			console.error('Error marcando notificación:', err);
			throw err;
		}
	}, []);

	/**
	 * Envía alertas a todos los estudiantes morosos
	 * (Función batch para cron o manual)
	 */
	const enviarAlertasAMorosos = useCallback(async () => {
		try {
			setLoading(true);
			setError(null);

			// 1. Obtener lista de morosos
			const { details: morosos } = await ReportService.getReporteMorosidad();

			// 2. Enviar alerta a cada uno
			const resultados = [];
			for (const moroso of morosos) {
				try {
					const result = await NotificationService.enviarAlertaVencimiento({
						estudianteId: moroso.EstudianteID,
						nombreEstudiante: moroso.Estudiante,
						emailPadre: moroso.EmailPadre,
						monto: moroso.MontoAdeudado,
						fechaVencimiento: moroso.FechaVencimiento,
						concepto: moroso.Concepto,
						diasAtraso: moroso.DiasAtraso,
					});
					resultados.push({ success: true, email: moroso.EmailPadre });
				} catch (err) {
					resultados.push({ success: false, email: moroso.EmailPadre, error: err.message });
				}
			}

			const exitosos = resultados.filter(r => r.success).length;
			const fallidos = resultados.filter(r => !r.success).length;

			setSuccessMessage(
				`Alertas enviadas: ${exitosos} exitosas, ${fallidos} fallidas`
			);
			setTimeout(() => setSuccessMessage(null), 5000);

			return resultados;
		} catch (err) {
			console.error('Error en alertas batch:', err);
			setError(err.message);
			throw err;
		} finally {
			setLoading(false);
		}
	}, []);

	return {
		// Estado - Reportes
		reportePagos,
		reporteMorosidad,
		reporteMatricula,
		reporteContable,
		reporteAcademico,

		// Estado - Proceso
		loading,
		exporting,
		error,
		successMessage,

		// Métodos - Reportes
		fetchReportePagos,
		fetchReporteMorosidad,
		fetchReporteMatricula,
		fetchReporteContable,
		fetchReporteAcademico,

		// Métodos - Exportación
		exportToCSV,
		exportToExcel,
		exportToJSON,
		exportToPDF,
		generateHTMLReport,

		// Métodos - Notificaciones
		enviarAlertaVencimiento,
		enviarReciboPago,
		guardarNotificacion,
		fetchNotificacionesNoLeidas,
		marcarNotificacionComoLeida,
		enviarAlertasAMorosos,
	};
};

export default useReports;
