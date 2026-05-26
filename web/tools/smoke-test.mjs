import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadEnv(fileName) {
	const filePath = path.join(rootDir, fileName);
	if (!fs.existsSync(filePath)) return;
	const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
	for (const line of lines) {
		const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
		if (match && !process.env[match[1]]) {
			process.env[match[1]] = match[2].replace(/^"|"$/g, '');
		}
	}
}

loadEnv('.env');
loadEnv('.env.local');

const url = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
	console.error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
	process.exit(1);
}

const supabase = createClient(url, anonKey);

const checks = [
	['Supabase auth responde', async () => supabase.auth.getSession()],
	['roles_permisos disponible', async () => supabase.from('roles_permisos').select('role_id').limit(1)],
	['profiles disponible', async () => supabase.from('profiles').select('id').limit(1)],
	['sucursales disponible', async () => supabase.from('sucursales').select('id,codigo').limit(1)],
	['notificacion_logs disponible', async () => supabase.from('notificacion_logs').select('id').limit(1)],
];

let failures = 0;

for (const [label, run] of checks) {
	const { error } = await run();
	if (error) {
		failures += 1;
		console.error(`FAIL: ${label} -> ${error.message}`);
	} else {
		console.log(`OK: ${label}`);
	}
}

if (failures > 0) {
	process.exit(1);
}

console.log('Smoke test completado.');
