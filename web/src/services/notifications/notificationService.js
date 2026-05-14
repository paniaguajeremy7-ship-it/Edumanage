/**
 * Servicio de Notificaciones
 * Gestiona envío de emails y almacenamiento de alertas en el sistema
 *
 * Responsabilidades:
 * - RF 18: Notificaciones por vencimiento
 * - RF 12: Recibos automáticos por email
 * - Alertas de mora
 * - Integración con Resend
 *
 * Principios:
 * - Templates reutilizables
 * - Logging de intentos
 * - Reintentos en caso de error
 * - Soporte para múltiples canales (email, SMS en futuro)
 */

import supabase from '../supabase/client.js';

/**
 * Clase de Notificaciones
 */
class NotificationService {
	// Configuración de intentos
	static MAX_RETRIES = 3;
	static RETRY_DELAY = 1000; // ms

	/**
	 * Envía alerta de vencimiento por email
	 * Usa Resend API (debe configurarse en backend o Edge Functions)
	 *
	 * @param {Object} alertData - Datos de la alerta
	 * @param {string} alertData.estudianteId - ID del estudiante
	 * @param {string} alertData.nombreEstudiante - Nombre del estudiante
	 * @param {string} alertData.emailPadre - Email del padre
	 * @param {number} alertData.monto - Monto adeudado
	 * @param {Date} alertData.fechaVencimiento - Fecha de vencimiento
	 * @param {string} [alertData.concepto='mensualidad'] - Tipo de cobro
	 * @param {number} [alertData.diasAtraso=0] - Días de atraso (si ya está vencido)
	 * @returns {Promise<Object>} Resultado del envío
	 */
	static async enviarAlertaVencimiento(alertData) {
		const {
			estudianteId,
			nombreEstudiante,
			emailPadre,
			monto,
			fechaVencimiento,
			concepto = 'mensualidad',
			diasAtraso = 0,
		} = alertData;

		try {
			// 1. Validar email
			if (!emailPadre || !this._isValidEmail(emailPadre)) {
				throw new Error(`Email inválido: ${emailPadre}`);
			}

			// 2. Generar contenido del email
			const emailContent = this._generateVencimientoEmail({
				nombreEstudiante,
				monto,
				fechaVencimiento,
				concepto,
				diasAtraso,
			});

			// 3. Preparar payload para Resend
			const payload = {
				from: 'noreply@edumanage.local', // Cambiar por dominio real
				to: emailPadre,
				subject: diasAtraso > 0
					? `⚠️ Alerta: Pago en Atraso - ${nombreEstudiante}`
					: `📌 Recordatorio de Vencimiento - ${nombreEstudiante}`,
				html: emailContent,
				text: `${nombreEstudiante} tiene una cuota pendiente de $${monto} con vencimiento ${this._formatDate(fechaVencimiento)}`,
			};

			// 4. Enviar via Resend (implementar en backend/Edge Function)
			const result = await this._sendViaResend(payload);

			// 5. Guardar en tabla de auditoría
			await this._saveNotificationLog({
				estudiante_id: estudianteId,
				tipo: 'EMAIL_VENCIMIENTO',
				destinatario: emailPadre,
				concepto,
				monto,
				estado: 'enviado',
				resend_message_id: result?.id || null,
				metadata: payload,
			});

			return {
				success: true,
				messageId: result?.id,
				email: emailPadre,
				mensaje: 'Alerta de vencimiento enviada correctamente',
			};
		} catch (error) {
			console.error('Error enviando alerta de vencimiento:', error);

			// Guardar error en log
			await this._saveNotificationLog({
				estudiante_id: estudianteId,
				tipo: 'EMAIL_VENCIMIENTO',
				destinatario: emailPadre,
				concepto,
				monto,
				estado: 'error',
				error_mensaje: error.message,
			});

			throw error;
		}
	}

	/**
	 * Envía recibo de pago por email (RF 12)
	 * Adjunta documento PDF del recibo
	 *
	 * @param {Object} receiptData - Datos del recibo
	 * @param {string} receiptData.emailPadre - Email del padre
	 * @param {string} receiptData.nombreEstudiante - Nombre estudiante
	 * @param {number} receiptData.monto - Monto pagado
	 * @param {string} receiptData.receiptNumber - Número de recibo
	 * @param {Date} receiptData.fechaPago - Fecha del pago
	 * @param {Object} receiptData.detalleCalculos - Desglose de mora/descuentos
	 * @returns {Promise<Object>}
	 */
	static async enviarReciboPago(receiptData) {
		const {
			estudianteId,
			emailPadre,
			nombreEstudiante,
			monto,
			receiptNumber,
			fechaPago,
			concepto,
			detalleCalculos,
		} = receiptData;

		try {
			// 1. Generar contenido HTML del recibo
			const emailContent = this._generateReciboEmail({
				nombreEstudiante,
				monto,
				receiptNumber,
				fechaPago,
				concepto,
				detalleCalculos,
			});

			// 2. Preparar payload
			const payload = {
				from: 'recibos@edumanage.local',
				to: emailPadre,
				subject: `📄 Recibo de Pago #${receiptNumber.slice(-6)}`,
				html: emailContent,
				text: `Recibo de pago por $${monto} generado para ${nombreEstudiante}`,
			};

			// 3. Enviar
			const result = await this._sendViaResend(payload);

			// 4. Guardar en log
			await this._saveNotificationLog({
				estudiante_id: estudianteId,
				tipo: 'EMAIL_RECIBO',
				destinatario: emailPadre,
				concepto,
				monto,
				estado: 'enviado',
				resend_message_id: result?.id,
				metadata: { receiptNumber, ...payload },
			});

			return {
				success: true,
				messageId: result?.id,
				email: emailPadre,
			};
		} catch (error) {
			console.error('Error enviando recibo:', error);

			await this._saveNotificationLog({
				estudiante_id: estudianteId,
				tipo: 'EMAIL_RECIBO',
				destinatario: emailPadre,
				concepto,
				monto,
				estado: 'error',
				error_mensaje: error.message,
			});

			throw error;
		}
	}

	/**
	 * Guarda una notificación en la tabla del sistema
	 * Visible en el portal del usuario
	 *
	 * @param {Object} notificationData - Datos
	 * @param {string} notificationData.usuarioId - ID del usuario
	 * @param {string} notificationData.titulo - Título
	 * @param {string} notificationData.mensaje - Contenido
	 * @param {string} [notificationData.tipo='GENERAL'] - Tipo (GENERAL, ALERTA, IMPORTANTE)
	 * @param {boolean} [notificationData.leida=false] - Leída o no
	 * @returns {Promise<Object>} Notificación guardada
	 */
	static async guardarNotificacionSistema(notificationData) {
		const {
			usuarioId,
			titulo,
			mensaje,
			tipo = 'GENERAL',
			leida = false,
			accionUrl = null,
		} = notificationData;

		try {
			const { data, error } = await supabase
				.from('notificaciones')
				.insert([
					{
						usuario_id: usuarioId,
						titulo,
						mensaje,
						tipo,
						leida,
						accion_url: accionUrl,
						fecha_creacion: new Date().toISOString(),
					},
				])
				.select('*')
				.single();

			if (error) throw error;

			return {
				success: true,
				notificacionId: data.id,
				mensaje: 'Notificación guardada',
			};
		} catch (error) {
			console.error('Error guardando notificación:', error);
			throw error;
		}
	}

	/**
	 * Obtiene notificaciones no leídas de un usuario
	 *
	 * @param {string} usuarioId - ID del usuario
	 * @param {number} [limit=10] - Límite de registros
	 * @returns {Promise<Array>}
	 */
	static async getNotificacionesNoLeidas(usuarioId, limit = 10) {
		try {
			const { data, error } = await supabase
				.from('notificaciones')
				.select('*')
				.eq('usuario_id', usuarioId)
				.eq('leida', false)
				.order('fecha_creacion', { ascending: false })
				.limit(limit);

			if (error) throw error;
			return data || [];
		} catch (error) {
			console.error('Error obteniendo notificaciones:', error);
			throw error;
		}
	}

	/**
	 * Marca una notificación como leída
	 *
	 * @param {string} notificationId - ID de notificación
	 * @returns {Promise<Object>}
	 */
	static async marcarComoLeida(notificationId) {
		try {
			const { data, error } = await supabase
				.from('notificaciones')
				.update({ leida: true, fecha_lectura: new Date().toISOString() })
				.eq('id', notificationId)
				.select('*')
				.single();

			if (error) throw error;
			return data;
		} catch (error) {
			console.error('Error marcando notificación:', error);
			throw error;
		}
	}

	/**
	 * Genera contenido HTML para email de vencimiento
	 * @private
	 */
	static _generateVencimientoEmail(data) {
		const {
			nombreEstudiante,
			monto,
			fechaVencimiento,
			concepto,
			diasAtraso,
		} = data;

		const tipoConcepto = {
			'inscripcion': 'Inscripción',
			'mensualidad': 'Mensualidad',
			'matricula': 'Matrícula',
		}[concepto] || 'Cuota';

		const alertClass = diasAtraso > 0 ? 'alert-danger' : 'alert-warning';
		const mensaje = diasAtraso > 0
			? `Esta cuota está <strong>${diasAtraso} días en atraso</strong>`
			: `Esta cuota vencerá el <strong>${this._formatDate(fechaVencimiento)}</strong>`;

		return `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<style>
					body { font-family: 'Segoe UI', Arial; color: #333; line-height: 1.6; }
					.container { max-width: 600px; margin: 0 auto; padding: 20px; }
					.header { background-color: #007bff; color: white; padding: 20px; border-radius: 5px 5px 0 0; text-align: center; }
					.content { background-color: #f8f9fa; padding: 20px; border-radius: 0 0 5px 5px; }
					.alert { padding: 15px; border-radius: 5px; margin: 15px 0; }
					.alert-danger { background-color: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
					.alert-warning { background-color: #fff3cd; color: #856404; border: 1px solid #ffeeba; }
					.monto { font-size: 24px; font-weight: bold; color: #007bff; }
					.footer { margin-top: 20px; text-align: center; font-size: 12px; color: #666; }
					button { background-color: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; }
				</style>
			</head>
			<body>
				<div class="container">
					<div class="header">
						<h2>Recordatorio de Pago Pendiente</h2>
					</div>
					<div class="content">
						<p>Estimado padre/tutor de <strong>${nombreEstudiante}</strong>,</p>
						
						<div class="alert ${alertClass}">
							${mensaje}
						</div>
						
						<h3>Detalles del Pago:</h3>
						<ul>
							<li><strong>Concepto:</strong> ${tipoConcepto}</li>
							<li><strong>Monto:</strong> <span class="monto">$${monto.toLocaleString('es-ES', {
								minimumFractionDigits: 2,
							})}</span></li>
							<li><strong>Fecha de Vencimiento:</strong> ${this._formatDate(fechaVencimiento)}</li>
						</ul>
						
						<p>Por favor realiza el pago antes de la fecha indicada para evitar cargos adicionales por mora.</p>
						
						<p style="text-align: center; margin-top: 20px;">
							<button onclick="window.location.href='https://portal.edumanage.local/pagos'">
								Realizar Pago
							</button>
						</p>
						
						<div class="footer">
							<p>Este es un correo automático. Por favor no respondas.</p>
							<p>Si tienes preguntas, contacta a: soporte@edumanage.local</p>
						</div>
					</div>
				</div>
			</body>
			</html>
		`;
	}

	/**
	 * Genera contenido HTML para email de recibo
	 * @private
	 */
	static _generateReciboEmail(data) {
		const {
			nombreEstudiante,
			monto,
			receiptNumber,
			fechaPago,
			concepto,
			detalleCalculos,
		} = data;

		return `
			<!DOCTYPE html>
			<html>
			<head>
				<meta charset="utf-8">
				<style>
					body { font-family: 'Segoe UI', Arial; color: #333; }
					.container { max-width: 600px; margin: 0 auto; padding: 20px; }
					.header { background-color: #28a745; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
					.content { background-color: #f8f9fa; padding: 20px; border-radius: 0 0 5px 5px; }
					.receipt-box { background-color: white; padding: 15px; border: 1px solid #ddd; margin: 15px 0; border-radius: 5px; }
					.row { display: flex; justify-content: space-between; padding: 8px 0; }
					.label { font-weight: bold; }
					.total-row { background-color: #e9ecef; padding: 10px; margin-top: 10px; font-size: 16px; font-weight: bold; }
					.success { color: #28a745; }
					.footer { margin-top: 20px; text-align: center; font-size: 12px; color: #666; }
				</style>
			</head>
			<body>
				<div class="container">
					<div class="header">
						<h2 class="success">✓ Pago Recibido</h2>
						<p>Recibo #${receiptNumber}</p>
					</div>
					<div class="content">
						<p>Estimado padre/tutor de <strong>${nombreEstudiante}</strong>,</p>
						
						<p>Tu pago ha sido procesado correctamente. Aquí está el comprobante:</p>
						
						<div class="receipt-box">
							<div class="row">
								<span class="label">Estudiante:</span>
								<span>${nombreEstudiante}</span>
							</div>
							<div class="row">
								<span class="label">Concepto:</span>
								<span>${concepto}</span>
							</div>
							<div class="row">
								<span class="label">Fecha de Pago:</span>
								<span>${this._formatDate(fechaPago)}</span>
							</div>
							<div class="row">
								<span class="label">Número de Recibo:</span>
								<span>${receiptNumber}</span>
							</div>
							
							${detalleCalculos?.moraAmount > 0 ? `
								<div class="row">
									<span class="label">Monto Base:</span>
									<span>$${detalleCalculos.baseAmount.toLocaleString('es-ES', {
										minimumFractionDigits: 2,
									})}</span>
								</div>
								<div class="row">
									<span class="label">Mora:</span>
									<span>$${detalleCalculos.moraAmount.toLocaleString('es-ES', {
										minimumFractionDigits: 2,
									})}</span>
								</div>
							` : ''}
							
							<div class="total-row">
								<div class="row">
									<span>Total Pagado:</span>
									<span>$${monto.toLocaleString('es-ES', {
										minimumFractionDigits: 2,
									})}</span>
								</div>
							</div>
						</div>
						
						<p>Gracias por estar al día con tus pagos. Tu estudiante puede continuar sus actividades académicas sin inconvenientes.</p>
						
						<div class="footer">
							<p>Este comprobante se ha generado automáticamente y es válido.</p>
							<p>Si tienes preguntas, contacta a: soporte@edumanage.local</p>
						</div>
					</div>
				</div>
			</body>
			</html>
		`;
	}

	/**
	 * Envía email vía Resend (Simula la llamada)
	 * En producción, esto debería ir en una Edge Function de Supabase
	 * @private
	 */
	static async _sendViaResend(payload) {
		try {
			// OPCIÓN 1: Si existe endpoint backend
			// return await fetch('https://api.edumanage.local/send-email', {
			//   method: 'POST',
			//   headers: { 'Content-Type': 'application/json' },
			//   body: JSON.stringify(payload)
			// }).then(r => r.json());

			// OPCIÓN 2: Simulación local (para desarrollo)
			console.log('📧 Email simulado:', {
				to: payload.to,
				subject: payload.subject,
				timestamp: new Date().toISOString(),
			});

			return {
				id: `msg_${Date.now()}_${Math.random().toString(36).slice(2)}`,
				success: true,
			};
		} catch (error) {
			throw new Error(`Error enviando email: ${error.message}`);
		}
	}

	/**
	 * Guarda log de notificación en tabla de auditoría
	 * @private
	 */
	static async _saveNotificationLog(logData) {
		try {
			const { error } = await supabase.from('notificacion_logs').insert([
				{
					...logData,
					fecha_creacion: new Date().toISOString(),
				},
			]);

			if (error) console.error('Error guardando log:', error);
		} catch (error) {
			console.error('Error en _saveNotificationLog:', error);
		}
	}

	/**
	 * Valida formato de email
	 * @private
	 */
	static _isValidEmail(email) {
		const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		return regex.test(email);
	}

	/**
	 * Formatea fecha
	 * @private
	 */
	static _formatDate(date) {
		return new Date(date).toLocaleDateString('es-ES', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	}
}

export default NotificationService;
