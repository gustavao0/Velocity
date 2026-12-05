import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const pastaServer = fileURLToPath(new URL('./server', import.meta.url));
const pastaClient = fileURLToPath(new URL('./client', import.meta.url));
const abrirNavegador = process.argv.includes('--open');

const TAG_API = '\x1b[33m[API]\x1b[0m';
const TAG_WEB = '\x1b[36m[WEB]\x1b[0m';

function imprimirComPrefixo(stream, prefixo, destino) {
  let buffer = '';

  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const linhas = buffer.split(/\r?\n/);
    buffer = linhas.pop() ?? '';

    for (const linha of linhas) {
      if (linha.trim()) {
        destino.write(`${prefixo} ${linha}\n`);
      }
    }
  });
}

function iniciarProcesso(pasta, prefixo) {
  const processo = spawn('npm run dev', {
    cwd: pasta,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  imprimirComPrefixo(processo.stdout, prefixo, process.stdout);
  imprimirComPrefixo(processo.stderr, prefixo, process.stderr);

  return processo;
}

console.log('===============================================');
console.log('  VELOCITY — API (3001) + FRONTEND (5173)');
console.log('  Pressione Ctrl + C para encerrar os dois.');
console.log('===============================================\n');

const processos = [
  iniciarProcesso(pastaServer, TAG_API),
  iniciarProcesso(pastaClient, TAG_WEB),
];

if (abrirNavegador) {
  setTimeout(() => {
    spawn('cmd /c start "" "http://localhost:5173"', {
      shell: true,
      stdio: 'ignore',
    });
  }, 3000);
}

let encerrando = false;

function encerrarTudo() {
  if (encerrando) return;
  encerrando = true;
  console.log('\nEncerrando API e Frontend...');

  for (const proc of processos) {
    if (!proc.pid) continue;

    if (process.platform === 'win32') {
      spawn(`taskkill /pid ${proc.pid} /T /F`, {
        shell: true,
        stdio: 'ignore',
      });
    } else {
      proc.kill('SIGTERM');
    }
  }

  setTimeout(() => process.exit(0), 300);
}

process.on('SIGINT', encerrarTudo);
process.on('SIGTERM', encerrarTudo);