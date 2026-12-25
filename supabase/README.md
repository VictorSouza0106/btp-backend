# Supabase local

O ambiente tem o identificador `btp-backend-local`. Use `npm run dev:local` para iniciar os serviços e o backend ou `npm run supabase:start` para iniciar somente o Supabase. `npm run supabase:stop` para os serviços preservando os dados.

Os scripts criam uma rede Docker com as portas publicadas em `127.0.0.1`. A CLI instalada como dependência de desenvolvimento fornece as credenciais locais ao backend; não é necessário copiar chaves nem modificar o `.env` remoto.

## Preparação do schema

Esta configuração ainda não inclui migrations da aplicação. Antes de testar `/proposals`, importe o schema das tabelas `task`, `event_type` e `proposal`, na ordem de suas dependências, e suas permissões. As definições completas de `task` e `event_type` não estão no backend, por isso não foram criadas tabelas substitutas.

Guarde as migrations compartilhadas em `supabase/migrations/`. Políticas permissivas usadas apenas para testes locais devem ficar separadas das migrations enviadas à produção. O início e a parada normais preservam as tabelas, dados e policies já configurados neste banco local.

Os seeds estão desabilitados até existir um arquivo de dados de teste. Depois que `seed.sql` for criado, habilite `db.seed.enabled` em `config.jsonc`. O Postgres local usa a versão 17 por padrão; ao importar o schema remoto, confira se `db.major_version` corresponde à versão do banco de origem.

## Docker

`docker info` deve funcionar no mesmo terminal onde você executa os scripts. Se houver `permission denied` no socket, configure o acesso do seu usuário ao daemon Docker. Os scripts não alteram permissões do sistema.

Referência: [desenvolvimento local com Supabase](https://supabase.com/docs/guides/local-development).
