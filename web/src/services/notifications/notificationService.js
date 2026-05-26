import supabase from '../supabase/client.js';
import EmailService from './emailService.js';

class NotificationService {
	static _isValidEmail(email) {
		return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
	}

	static _formatDate(date) {
		return new Date(date).toLocaleDateString('es-DO', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	}

	static async _saveNotificationLog(logData) {
		const payload = {
			usuario_id: logData.usuario_id || null,
			tipo: logData.tipo,
			destinatario: logData.destinatario,
			concepto: logData.concepto || null,
			estado: logData.estado === 'error' ? 'fallido' : logData.estado,
			provider_message_id: logData.provider_message_id || logData.messageId || null,
			error_mensaje: logData.error_mensaje || null,
			metadata: {
				estudiante_id: logData.estudiante_id,
				monto: logData.monto,
				...(logData.metadata || {}),
			},
			fecha_creacion: new Date().toISOString(),
		};

		const { error } = await supabase.from('notificacion_logs').insert(payload);
		if (error) console.error('Error guardando log de notificacion:', error);
	}

	static async _sendEmail({ to, subject, html, text, template, metadata }) {
		const result = await EmailService.sendTransactionalEmail({
			to,
			subject,
			html,
			text,
			template,
			metadata,
		});
		return { id: result?.messageId, ...result };
	}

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

		if (!emailPadre || !this._isValidEmail(emailPadre)) {
			throw new Error(`Email invalido: ${emailPadre}`);
		}

		const subject = diasAtraso > 0
			? `Pago en atraso - ${nombreEstudiante}`
			: `Recordatorio de vencimiento - ${nombreEstudiante}`;
		const html = `
			<p>Estimado padre/tutor de <strong>${nombreEstudiante}</strong>,</p>
			<p>${diasAtraso > 0
		? `Esta cuota tiene <strong>${diasAtraso} dias de atraso</strong>.`
		: `Esta cuota vence el <strong>${this._formatDate(fechaVencimiento)}</strong>.`}</p>
			<p><strong>Concepto:</strong> ${concepto}</p>
			<p><strong>Monto:</strong> ${Number(monto || 0).toLocaleString('es-DO', { style: 'currency', currency: 'DOP' })}</p>
		`;
		const text = `${nombreEstudiante} tiene una cuota pendiente de ${monto} con vencimiento ${this._formatDate(fechaVencimiento)}.`;

		try {
			const result = await this._sendEmail({
				to: emailPadre,
				subject,
				html,
				text,
				template: 'vencimiento',
				metadata: { estudianteId, monto, concepto, fechaVencimiento, diasAtraso },
			});
			await this._saveNotificationLog({
				estudiante_id: estudianteId,
				tipo: 'EMAIL_VENCIMIENTO',
				destinatario: emailPadre,
				concepto,
				monto,
				estado: 'enviado',
				messageId: result?.id,
				metadata: { subject },
			});
			return { success: true, messageId: result?.id, email: emailPadre };
		} catch (error) {
			await this._saveNotificationLog({
				estudiante_id: estudianteId,
				tipo: 'EMAIL_VENCIMIENTO',
				destinatario: emailPadre,
				concepto,
				monto,
				estado: 'fallido',
				error_mensaje: error.message,
			});
			throw error;
		}
	}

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

		const subject = `Recibo de pago #${String(receiptNumber || '').slice(-6)}`;
		const html = `
			<p>Estimado padre/tutor de <strong>${nombreEstudiante}</strong>,</p>
			<p>Tu pago fue procesado correctamente.</p>
			<p><strong>Recibo:</strong> ${receiptNumber}</p>
			<p><strong>Concepto:</strong> ${concepto}</p>
			<p><strong>Fecha:</strong> ${this._formatDate(fechaPago)}</p>
			<p><strong>Total:</strong> ${Number(monto || 0).toLocaleString('es-DO', { style: 'currency', currency: 'DOP' })}</p>
		`;
		const text = `Recibo de pago ${receiptNumber} por ${monto} generado para ${nombreEstudiante}.`;

		try {
			const result = await this._sendEmail({
				to: emailPadre,
				subject,
				html,
				text,
				template: 'recibo_pago',
				metadata: { estudianteId, receiptNumber, detalleCalculos },
			});
			await this._saveNotificationLog({
				estudiante_id: estudianteId,
				tipo: 'EMAIL_RECIBO',
				destinatario: emailPadre,
				concepto,
				monto,
				estado: 'enviado',
				messageId: result?.id,
				metadata: { receiptNumber },
			});
			return { success: true, messageId: result?.id, email: emailPadre };
		} catch (error) {
			await this._saveNotificationLog({
				estudiante_id: estudianteId,
				tipo: 'EMAIL_RECIBO',
				destinatario: emailPadre,
				concepto,
				monto,
				estado: 'fallido',
				error_mensaje: error.message,
			});
			throw error;
		}
	}

	static async guardarNotificacionSistema(notificationData) {
		const {
			usuarioId,
			titulo,
			mensaje,
			tipo = 'GENERAL',
			leida = false,
			accionUrl = null,
		} = notificationData;

		const { data, error } = await supabase
			.from('notificaciones')
			.insert({
				usuario_id: usuarioId,
				titulo,
				mensaje,
				tipo,
				leida,
				accion_url: accionUrl,
				fecha_creacion: new Date().toISOString(),
			})
			.select()
			.single();

		if (error) throw error;
		return { success: true, notificacionId: data.id, mensaje: 'Notificacion guardada' };
	}

	static async getNotificacionesNoLeidas(usuarioId, limit = 10) {
		const { data, error } = await supabase
			.from('notificaciones')
			.select('*')
			.eq('usuario_id', usuarioId)
			.eq('leida', false)
			.order('fecha_creacion', { ascending: false })
			.limit(limit);

		if (error) throw error;
		return data || [];
	}

	static async marcarComoLeida(notificationId) {
		const { data, error } = await supabase
			.from('notificaciones')
			.update({ leida: true, fecha_lectura: new Date().toISOString() })
			.eq('id', notificationId)
			.select()
			.single();

		if (error) throw error;
		return data;
	}
}

export default NotificationService;
