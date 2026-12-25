# btp-backend

Base de uma API HTTP com Fastify, TypeScript e módulos ES (ESM).

## Requisitos

- Node.js 22.18 ou superior. O arquivo `.nvmrc` seleciona a linha 22.
- npm.

## Desenvolvimento

Para iniciar o Supabase local e o backend com um único comando, tenha o Docker em execução e acesso ao daemon (`docker info` deve funcionar):

```bash
npm install
npm run dev:local
```

Esse comando inicia os serviços locais, aguarda o Supabase e passa sua URL e chave pública ao backend automaticamente. A primeira execução baixa as imagens Docker. O backend reinicia quando o código muda.

| Serviço | Endereço padrão |
| --- | --- |
| Backend / Insomnia | `http://127.0.0.1:3000` |
| API Supabase local | `http://127.0.0.1:54321` |
| Studio local | `http://127.0.0.1:54323` |

`Ctrl+C` encerra o backend e para o Supabase que esse comando iniciou, preservando os dados. Se o Supabase já estava ligado antes, ele continua em execução; use `npm run supabase:stop` para desligá-lo. `npm run supabase:start` permite iniciar somente o Supabase.

O modo `dev:local` carrega apenas o `.env.local` opcional, força o backend a escutar em `127.0.0.1` e usa as credenciais locais retornadas pela CLI. Para personalizar porta e logs, crie `.env.local` com:

```dotenv
PORT=3000
LOG_LEVEL=info
```

Se a porta `3000` já estiver ocupada, o comando avisa antes de iniciar o Supabase. Nesse caso, encerre o outro servidor ou configure `PORT=3001` no `.env.local`.

O banco local começa sem as tabelas da aplicação. Antes de testar o CRUD, importe a estrutura de `task`, `event_type` e `proposal`, incluindo suas permissões. Consulte `supabase/README.md`. A RLS também se aplica ao ambiente local.

Para iniciar somente o backend com a configuração do `.env`:

```bash
npm run dev
```

O servidor inicia em `http://localhost:3000` e reinicia automaticamente quando o código muda.

O Node executa o TypeScript diretamente em desenvolvimento. A checagem de tipos é feita separadamente por `npm run typecheck`; não é necessário instalar um executor adicional.

## Variáveis de ambiente

A aplicação funciona com os valores padrão, mesmo sem um `.env`. Para personalizar a configuração:

```bash
cp .env.example .env
```

| Variável | Padrão | Finalidade |
| --- | --- | --- |
| `NODE_ENV` | `development` | Aceita `development`, `test` ou `production`. |
| `HOST` | `0.0.0.0` | Interface de rede em que o servidor escuta. |
| `PORT` | `3000` | Porta HTTP, entre 1 e 65535. |
| `LOG_LEVEL` | `info` | Aceita `fatal`, `error`, `warn`, `info`, `debug`, `trace` ou `silent`. |
| `SUPABASE_URL` | vazio | URL do projeto Supabase. |
| `SUPABASE_PUBLISHABLE_KEY` | vazio | Chave pública do projeto, respeitando as políticas RLS. |

Os comandos `dev` e `start` carregam o `.env` automaticamente. Variáveis já definidas no ambiente têm prioridade. Configurações inválidas impedem a inicialização com uma mensagem de erro.

Preencha `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` no `.env` local. As duas variáveis devem estar configuradas juntas. O `.env` está no `.gitignore`; mantenha chaves secretas do Supabase apenas no ambiente do servidor e nunca no código ou em arquivos versionados.

## Rota de saúde

```bash
curl http://localhost:3000/health
```

Resposta HTTP 200:

```json
{ "status": "ok" }
```

Essa rota confirma que a API está respondendo. Ela não verifica serviços externos.

## CRUD de proposals

O módulo `src/feature/proposal` usa a tabela `public.proposal` no Supabase e expõe:

| Método | Rota | Ação |
| --- | --- | --- |
| `GET` | `/proposals` | Lista proposals. |
| `GET` | `/proposals/:id` | Busca uma proposal pelo UUID. |
| `POST` | `/proposals` | Cria uma proposal. |
| `PATCH` | `/proposals/:id` | Atualiza os campos enviados. |
| `DELETE` | `/proposals/:id` | Exclui uma proposal. |

Os campos aceitos no corpo são `customer`, `plans`, `url`, `task` e `event_type`. `id` e `created_at` são gerados pelo banco.

## Comandos

| Comando | Finalidade |
| --- | --- |
| `npm run dev:local` | Inicia Supabase local e backend com reinício automático do código. |
| `npm run supabase:start` | Inicia somente o Supabase local. |
| `npm run supabase:stop` | Para o Supabase local preservando os dados. |
| `npm run dev` | Inicia somente o backend usando o `.env`. |
| `npm run typecheck` | Verifica os tipos da aplicação e dos testes. |
| `npm test` | Executa os testes com o test runner nativo do Node. |
| `npm run test:watch` | Executa os testes novamente quando o código muda. |
| `npm run build` | Compila a aplicação para JavaScript na pasta `dist/`. |
| `npm start` | Inicia a aplicação compilada; execute o build primeiro. |

Para executar a versão compilada em produção, configure `NODE_ENV=production` no ambiente e use:

```bash
npm run build
npm start
```

## Estrutura

```text
src/
  app.ts          # Cria e configura a aplicação Fastify.
  server.ts       # Inicia o HTTP e trata o encerramento do processo.
  config/env.ts   # Lê e valida as variáveis de ambiente.
  feature/proposal/ # CRUD MVC e tipos da tabela proposal.
  routes/health.ts
scripts/
  local-dev.mjs   # Inicia e encerra o ambiente local.
supabase/
  config.jsonc    # Configuração dos serviços locais.
test/
  app.test.ts     # Verifica a rota sem precisar abrir uma porta.
  env.test.ts     # Verifica os valores padrão e configurações inválidas.
```

`app.ts` fica separado de `server.ts` para permitir testes com `app.inject()`. Adicione novas rotas como plugins em `src/routes/` e registre-as em `app.ts`.

O Fastify gera logs estruturados em JSON. O servidor trata `SIGINT` e `SIGTERM` com `app.close()`, permitindo concluir requisições em andamento antes de encerrar.

A aplicação configura o cliente Supabase e inclui o CRUD da tabela `proposal`. Autenticação e deploy ainda não estão configurados.
