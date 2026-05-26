import { spawn } from 'node:child_process';

const run = (command, args, options = {}) => new Promise((resolve, reject) => {
	const child = spawn(command, args, {
		stdio: options.stdio || 'inherit',
		shell: process.platform === 'win32',
		...options,
	});

	child.on('exit', (code) => {
		if (code === 0) resolve();
		else reject(new Error(`${command} ${args.join(' ')} salio con codigo ${code}`));
	});
});

const waitForHealth = async (url, timeoutMs = 15000) => {
	const startedAt = Date.now();
	let lastError;

	while (Date.now() - startedAt < timeoutMs) {
		try {
			const response = await fetch(url);
			if (response.ok) return await response.json();
		} catch (error) {
			lastError = error;
		}
		await new Promise((resolve) => setTimeout(resolve, 500));
	}

	throw lastError || new Error(`No hubo respuesta de ${url}`);
};

const api = spawn('node', ['tools/run-python.mjs', 'run.py'], {
	stdio: 'inherit',
	shell: process.platform === 'win32',
});

try {
	const health = await waitForHealth('http://localhost:3001/health');
	console.log('API OK:', health);
	await run('npm', ['run', 'smoke', '--prefix', 'web']);
	console.log('Smoke test completo.');
} finally {
	api.kill();
}
