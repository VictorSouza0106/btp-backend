import { buildApp } from './app.ts';
import { loadEnv } from './config/env.ts';

async function main() {
  const config = loadEnv();
  const app = buildApp({
    logger: {
      level: config.logLevel,
      redact: ['req.headers.authorization', 'req.headers.cookie'],
    },
  });

  async function shutdown(signal: NodeJS.Signals) {
    app.log.info({ signal }, 'Encerrando o servidor.');

    try {
      await app.close();
    } catch (error) {
      app.log.error(error, 'Falha ao encerrar o servidor.');
      process.exitCode = 1;
    }
  }

  process.once('SIGINT', () => { void shutdown('SIGINT'); });
  process.once('SIGTERM', () => { void shutdown('SIGTERM'); });

  try {
    await app.listen({ host: config.host, port: config.port });
  } catch (error) {
    app.log.error(error, 'Falha ao iniciar o servidor.');
    process.exitCode = 1;
    await app.close();
  }
}

void main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Falha ao iniciar o servidor.';
  process.stderr.write(message + '\n');
  process.exitCode = 1;
});
