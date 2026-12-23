import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const servidorUnificado = path.join(__dirname, 'server/src/index.js');

console.log('Iniciando Velocity (Front-end + Back-end unificados em http://localhost:3000)...\n');

const proc = spawn(process.execPath, [servidorUnificado], {
  cwd: __dirname,
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.PORT || '3000' },
});

function encerrar() {
  if (!proc.killed) {
    proc.kill('SIGINT');
  }
  process.exit(0);
}

process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
proc.on('exit', (code) => process.exit(code ?? 0));