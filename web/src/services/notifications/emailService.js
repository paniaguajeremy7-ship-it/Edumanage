import supabase from '../supabase/client.js';

export class EmailService {
	static async sendTransactionalEmail({ to, subject, html, text, template = 'custom', metadata = {} }) {
		if (!to || !subject || (!html && !text)) {
			throw new Error('Correo incompleto: destinatario, asunto y contenido son obligatorios.');
		}

		const { data, error } = await supabase.functions.invoke('send-email', {
			body: { to, subject, html, text, template, metadata },
		});

		if (error) {
			await this.logEmail({ to, subject, template, estado: 'fallido', error_mensaje: error.message, metadata });
			throw error;
		}

		await this.logEmail({
			to,
			subject,
			template,
			estado: 'enviado',
			provider_message_id: data?.messageId,
			metadata,
		});

		return data;
	}

	static async sendValidationEmail({ to, name, validationUrl }) {
		return this.sendTransactionalEmail({
			to,
			subject: 'Valida tu cuenta de EduManage',
			template: 'validacion_cuenta',
			html: `
				<p>Hola ${name || ''},</p>
				<p>Confirma tu correo para activar tu cuenta en EduManage.</p>
				<p><a href="${validationUrl}">Validar cuenta</a></p>
			`,
			text: `Valida tu cuenta de EduManage: ${validationUrl}`,
			metadata: { validationUrl },
		});
	}

	static async logEmail({ to, subject, template, estado, provider_message_id, error_mensaje, metadata }) {
		const { data, error } = await supabase
			.from('notificacion_logs')
			.insert({
				tipo: `EMAIL_${template}`.toUpperCase(),
				destinatario: to,
				concepto: subject,
				estado,
				provider_message_id,
				error_mensaje,
				metadata,
			})
			.select()
			.single();

		if (error) throw error;
		return data;
	}
}

export default EmailService;
