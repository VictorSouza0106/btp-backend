import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadEnv } from '../src/config/env.ts';

test('usa valores padrão quando não existe configuração de ambiente', () => {
  assert.deepEqual(loadEnv({}), {
    nodeEnv: 'development',
    host: '0.0.0.0',
    port: 3000,
    logLevel: 'info',
  });
});

test('permite configurar o servidor por variáveis de ambiente', () => {
  assert.deepEqual(loadEnv({
    NODE_ENV: 'production',
    HOST: '127.0.0.1',
    PORT: '8080',
    LOG_LEVEL: 'warn',
  }), {
    nodeEnv: 'production',
    host: '127.0.0.1',
    port: 8080,
    logLevel: 'warn',
  });
});

test('rejeita portas inválidas antes de iniciar o servidor', () => {
  for (const port of ['', '0', '-1', '65536', '3000.5', 'abc']) {
    assert.throws(() => loadEnv({ PORT: port }), /PORT/);
  }
});

test('rejeita configurações inválidas de ambiente, host e logs', () => {
  assert.throws(() => loadEnv({ NODE_ENV: 'invalid' }), /NODE_ENV/);
  assert.throws(() => loadEnv({ HOST: ' ' }), /HOST/);
  assert.throws(() => loadEnv({ LOG_LEVEL: 'invalid' }), /LOG_LEVEL/);
});
