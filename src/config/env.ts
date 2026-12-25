const logLevels = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

export function loadEnv(env: NodeJS.ProcessEnv = process.env) {
  const nodeEnv = env.NODE_ENV ?? 'development';

  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error('NODE_ENV deve ser development, test ou production.');
  }

  const host = env.HOST?.trim() ?? '0.0.0.0';

  if (host.length === 0) {
    throw new Error('HOST não pode estar vazio.');
  }

  const rawPort = env.PORT ?? '3000';
  const port = Number(rawPort);

  if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT deve ser um número inteiro entre 1 e 65535.');
  }

  const logLevel = logLevels.find((level) => level === (env.LOG_LEVEL ?? 'info'));

  if (logLevel === undefined) {
    throw new Error('LOG_LEVEL deve ser um destes valores: ' + logLevels.join(', ') + '.');
  }

  return { nodeEnv, host, port, logLevel };
}
