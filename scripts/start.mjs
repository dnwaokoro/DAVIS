import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();
const backend = path.join(root, 'backend');
const venvPython = process.platform === 'win32'
  ? path.join(backend, '.venv', 'Scripts', 'python.exe')
  : path.join(backend, '.venv', 'bin', 'python');
const python = existsSync(venvPython)
  ? venvPython
  : process.platform === 'win32' ? 'py' : 'python3';

const server = spawn(
  python,
  ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000'],
  { cwd: backend, stdio: 'inherit' },
);

server.on('error', (error) => {
  console.error(`Could not start SoundCite: ${error.message}`);
  console.error('Create backend/.venv and install backend/requirements.txt, then try again.');
  process.exitCode = 1;
});

server.on('exit', (code) => {
  process.exitCode = code ?? 0;
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.kill(signal));
}
