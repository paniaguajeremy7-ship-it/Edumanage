import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const root = process.cwd();
const home = os.homedir();

const candidates = [
	process.env.PYTHON,
	process.env.VIRTUAL_ENV && path.join(process.env.VIRTUAL_ENV, 'Scripts', 'python.exe'),
	path.join(root, 'venv', 'Scripts', 'python.exe'),
	path.join(root, '..', '..', 'venv', 'Scripts', 'python.exe'),
	'python',
	'py',
	path.join(home, '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'python', 'python.exe'),
].filter(Boolean);

const uniqueCandidates = [...new Set(candidates)];

const canRun = (candidate) => {
	if (candidate.includes(path.sep) && !fs.existsSync(candidate)) return false;
	const check = spawnSync(candidate, ['-c', 'import sys; print(sys.version)'], {
		encoding: 'utf8',
		shell: false,
	});
	return check.status === 0;
};

const python = uniqueCandidates.find(canRun);

if (!python) {
	console.error('No se encontro un Python funcional. Instala Python 3.11+ o arregla el venv del proyecto.');
	process.exit(1);
}

const result = spawnSync(python, args, {
	stdio: 'inherit',
	shell: false,
});

process.exit(result.status ?? 1);
