import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../src/config/env.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const cliPath = fileURLToPath(new URL('../node_modules/supabase/dist/supabase.js', import.meta.url));
const mode = process.argv[2] ?? 'dev';
const network = 'btp-backend-local';
const cliEnv = { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' };
let activeChild;
let interrupted;
let cleaningUp = false;
let startedHere = false;
let startAttempted = false;
let keepRunning = false;

function run(command, args, { output = 'capture', env = cliEnv } = {}) {
  if (interrupted && !cleaningUp) {
    throw new Error('Inicialização interrompida.');
  }

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env,
      // A CLI imprime credenciais no resumo do start. Mostramos apenas o progresso no stderr.
      stdio: output === 'capture' ? ['ignore', 'pipe', 'pipe']
        : output === 'progress' ? ['inherit', 'ignore', 'inherit'] : 'inherit',
    });
    activeChild = child;
    let stdout = '';
    child.stdout?.on('data', (chunk) => { stdout += chunk; });
    child.stderr?.resume();
    child.once('error', (error) => {
      if (activeChild === child) activeChild = undefined;
      reject(new Error(`Não foi possível executar ${command}: ${error.code ?? error.message}`));
    });
    child.once('close', (code, signal) => {
      if (activeChild === child) activeChild = undefined;
      resolve({ code: code ?? 1, signal, stdout });
    });
  });
}

function supabase(args, options) {
  return run(process.execPath, [cliPath, ...args], options);
}

function assertSuccess(result, message) {
  if (result.code !== 0) throw new Error(message);
}

function readLocalConnection(result) {
  assertSuccess(result, 'Não foi possível consultar o Supabase local.');
  let status;
  try {
    status = JSON.parse(result.stdout);
  } catch {
    throw new Error('A CLI não retornou um status JSON válido.');
  }

  let url;
  try {
    url = new URL(status.API_URL);
  } catch {
    throw new Error('O status do Supabase não contém uma API_URL válida.');
  }
  if (!['http:', 'https:'].includes(url.protocol)
      || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
      || url.username || url.password) {
    throw new Error('dev:local exige uma API_URL local (localhost ou loopback).');
  }

  const key = status.PUBLISHABLE_KEY || status.ANON_KEY;
  if (typeof key !== 'string' || !key.trim()) {
    throw new Error('O Supabase local não retornou uma chave pública. Confira se Auth está habilitado.');
  }
  return { url: url.origin, key };
}

async function prepareNetwork() {
  const result = await run('docker', ['network', 'inspect', network]);
  if (result.code === 0) {
    const [existing] = JSON.parse(result.stdout);
    if (existing?.Options?.['com.docker.network.bridge.host_binding_ipv4'] !== '127.0.0.1') {
      throw new Error(`A rede Docker ${network} deve publicar portas apenas em 127.0.0.1.`);
    }
    return;
  }

  assertSuccess(await run('docker', [
    'network', 'create', '--opt', 'com.docker.network.bridge.host_binding_ipv4=127.0.0.1', network,
  ]), 'Não foi possível criar a rede Docker local.');
}

function checkBackendPort(port) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', (error) => reject(new Error(error.code === 'EADDRINUSE'
      ? `A porta ${port} já está em uso. Encerre esse servidor ou defina PORT=3001 no .env.local.`
      : `Não foi possível abrir a porta ${port}: ${error.message}`)));
    probe.listen(port, '127.0.0.1', () => probe.close(resolve));
  });
}

function interrupt(signal) {
  if (interrupted || cleaningUp) return;
  interrupted = signal;
  activeChild?.kill('SIGTERM');
}

process.on('SIGINT', () => interrupt('SIGINT'));
process.on('SIGTERM', () => interrupt('SIGTERM'));

try {
  if (!['dev', 'start', 'stop'].includes(mode)) {
    throw new Error('Uso: node scripts/local-dev.mjs [dev|start|stop]');
  }

  assertSuccess(await run('docker', ['info', '--format', '{{.ServerVersion}}']),
    'Docker indisponível. Inicie o Docker e confirme que "docker info" funciona neste terminal.');

  const backendConfig = mode === 'dev'
    ? loadEnv({ ...process.env, NODE_ENV: 'development', HOST: '127.0.0.1' })
    : undefined;
  if (backendConfig) await checkBackendPort(backendConfig.port);

  if (mode === 'stop') {
    assertSuccess(await supabase(['stop'], { output: 'progress' }), 'Não foi possível parar o Supabase local.');
    console.log('Supabase local parado. Os dados foram preservados.');
  } else {
    const previous = await supabase(['status', '-o', 'json']);
    startedHere = previous.code !== 0;
    await prepareNetwork();
    console.log('Iniciando Supabase local. A primeira execução pode baixar as imagens Docker.');
    startAttempted = true;
    assertSuccess(await supabase(['start', '--network-id', network], { output: 'progress' }),
      'Falha ao iniciar o Supabase local. Confira a saída da CLI acima.');
    const connection = readLocalConnection(await supabase(['status', '-o', 'json']));
    console.log(`Supabase local: ${connection.url}`);
    console.log('Studio local: http://127.0.0.1:54323');

    if (mode === 'start') {
      keepRunning = true;
    } else {
      // A configuração local tem precedência sobre qualquer credencial Supabase herdada do terminal.
      const backendEnv = Object.fromEntries(
        Object.entries(process.env).filter(([name]) => !name.startsWith('SUPABASE_')),
      );
      Object.assign(backendEnv, {
        NODE_ENV: 'development',
        HOST: '127.0.0.1',
        PORT: String(backendConfig.port),
        LOG_LEVEL: backendConfig.logLevel,
        SUPABASE_URL: connection.url,
        SUPABASE_PUBLISHABLE_KEY: connection.key,
      });
      console.log(`Iniciando backend em http://127.0.0.1:${backendEnv.PORT}. Ctrl+C para encerrar.`);
      const backend = await run(process.execPath, ['--watch', 'src/server.ts'], {
        output: 'inherit', env: backendEnv,
      });
      process.exitCode = backend.code;
    }
  }
} catch (error) {
  if (!interrupted) {
    console.error(error.message);
    process.exitCode = 1;
  }
} finally {
  cleaningUp = true;
  if (startedHere && startAttempted && (!keepRunning || interrupted)) {
    console.log('Parando Supabase local e preservando os dados...');
    try {
      assertSuccess(await supabase(['stop'], { output: 'progress' }), 'Falha ao parar Supabase.');
    } catch {
      console.error('Execute npm run supabase:stop para finalizar o Supabase local.');
      process.exitCode = 1;
    }
  } else if (mode === 'dev' && startAttempted && !startedHere) {
    console.log('O Supabase já estava ligado. Use npm run supabase:stop quando terminar.');
  }
  if (interrupted) process.exitCode = interrupted === 'SIGINT' ? 130 : 143;
}
