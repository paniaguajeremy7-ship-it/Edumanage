import { SmtpClient } from 'https://deno.land/x/smtp@v0.7.0/mod.ts';

type EmailPayload = {
	to: string;
	subject: string;
	html?: string;
	text?: string;
	template?: string;
	metadata?: Record<string, unknown>;
};

const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const requiredEnv = (name: string) => {
	const value = Deno.env.get(name);
	if (!value) throw new Error(`Missing ${name}`);
	return value;
};

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') {
		return new Response('ok', { headers: corsHeaders });
	}

	try {
		const payload = await req.json() as EmailPayload;
		if (!payload.to || !payload.subject || (!payload.html && !payload.text)) {
			return Response.json({ error: 'Invalid email payload' }, { status: 400, headers: corsHeaders });
		}

		const client = new SmtpClient();
		await client.connectTLS({
			hostname: requiredEnv('SMTP_HOST'),
			port: Number(Deno.env.get('SMTP_PORT') || 465),
			username: requiredEnv('SMTP_USER'),
			password: requiredEnv('SMTP_PASSWORD'),
		});

		const from = Deno.env.get('SMTP_FROM') || requiredEnv('SMTP_USER');
		await client.send({
			from,
			to: payload.to,
			subject: payload.subject,
			content: payload.text || payload.html?.replace(/<[^>]+>/g, ' ') || '',
			html: payload.html,
		});
		await client.close();

		return Response.json({
			ok: true,
			messageId: crypto.randomUUID(),
			template: payload.template || 'custom',
		}, { headers: corsHeaders });
	} catch (error) {
		return Response.json({
			ok: false,
			error: error instanceof Error ? error.message : 'Unknown SMTP error',
		}, { status: 500, headers: corsHeaders });
	}
});
