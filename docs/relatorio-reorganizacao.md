# Relatório da reorganização (23/12/2026)

## 1. Estrutura original
- Três `package.json` (raiz, `server/`, `api/`) e dois lockfiles.
- Backend em `server/` (`src/`, `migrations/`, `schema.sql`, `tests/`).
- `server/node_modules/` versionado no Git (3.553 arquivos).
- Leitura do cookie e hash do token repetidos em arquivos diferentes.
- `public/` já seguia o padrão do Nexa Play (`index.html`, `paginas/`, `css/`, `js/`).
- `referencia/site-antigo/`: cópia do site antigo, fora do Git (15 arquivos iguais aos de `public/`).
- Dois `.env` com `DATABASE_URL` diferentes.

## 2. O que veio do Nexa Play
- Um único `package.json` na raiz.
- `src/` com `config`, `controllers`, `middlewares`, `models`, `routes`, `services`.
- `db/` na raiz para migrações e esquema; `tests/` na raiz; `.env.example` na raiz.
- Nomes `authController.js`, `authRoutes.js`, `database.js`, `session.js`, `rateLimit.js`, `auth.js`.

Não copiado, por ser específico do Nexa: CommonJS (o Graphos já é ES Modules), JWT e bcrypt (o Graphos usa sessão opaca e scrypt), hospedagem no Render com rewrite, um arquivo por modelo, Express servindo o site.
`utils/` não foi criado porque não haveria o que colocar.

## 3. Removidos
| Arquivo | Motivo |
|---|---|
| `server/` | conteúdo movido (tabela abaixo) |
| `server/node_modules/` | dependências não se versionam |
| `server/package.json`, `server/package-lock.json` | unificados na raiz, mesmas versões de execução |
| `server/.env.example` | substituído por `.env.example` |
| `api/package.json` | a raiz já declara `"type": "module"` |
| `public/css/legado/licao.css` | nenhuma página carregava; cópia igual em `referencia/site-antigo/css/` |
| `referencia/site-antigo/witch -c graphos-v1.4` | saída de um comando git salva por engano |
| dependência `@supabase/server` | nenhum código importava |
| `node_modules/` da raiz | não vai no pacote entregue; rode `npm install` |

## 4. Criados, movidos e modificados
| Antes | Depois |
|---|---|
| `server/src/{app,server,vercel}.js` | `src/` |
| `server/src/config/env.js` | `src/config/env.js` |
| `server/src/db/conexao.js` | `src/config/database.js` |
| `server/src/db/migrate.js` | `src/services/migrations.js` |
| `server/src/db/modelos.js` | `src/models/index.js` |
| `server/src/auth/repo.js` | `src/models/repositorio.js` |
| `server/src/auth/servico.js` | `src/services/authService.js` |
| `server/src/routes/auth.js` | `src/routes/authRoutes.js` + `src/controllers/authController.js` |
| `server/src/routes/estado.js` | `src/routes/estadoRoutes.js` + `src/controllers/estadoController.js` + `src/services/estadoService.js` |
| `server/src/middlewares/protecao.js` | `src/middlewares/protecao.js` + `rateLimit.js` |
| `server/migrations/`, `server/schema.sql` | `db/migrations/` (mesmo conteúdo), `db/schema.sql` |
| `server/tests/` | `tests/api/` |
| `server/.env` | `.env.server-antigo` (preservado; não é lido) |

Novos: `src/services/session.js`, `src/middlewares/auth.js`, `tests/api/contrato-cliente.test.js`, `.env.example`, `.vercelignore`.
Modificados: `package.json`, `package-lock.json`, `vercel.json`, `.gitignore`, `api/*.js`, `scripts/serve.mjs`, `public/js/nucleo/conta.js`, `tests/conta.test.mjs`, `README.md`, `docs/`.

## 5. Nova estrutura
Ver `README.md`.

## 6. Problemas encontrados e corrigidos
1. **API falhava no pacote da Vercel.** O `pg`, carregado dinamicamente pelo Sequelize, ficava de fora. Na simulação com `@vercel/nft`, `/api/saude` respondia 500 (etapa "conexao"); com `dialectModule: pg`, 200.
2. **Loop de recarregamento** para usuário logado que voltava à Home depois de concluir uma fase (15 recarregamentos em 5 s no original). Corrigido em `conta.js`, com teste.
3. O servidor local caía com endereço malformado (ex.: `/%E0`). Agora responde 400.
4. Prevenção na Vercel: `framework: null` (evita que `src/app.js` seja tratado como app Express) e `includeFiles` para as migrações.
5. Acrescentados os cabeçalhos `X-Content-Type-Options` e `Referrer-Policy` nas páginas.

## 7. Testes
| Verificação | Resultado |
|---|---|
| Frontend (`npm test`) | antes 219/219; depois 220/220 |
| API (`npm run test:api`, PostgreSQL 16) | antes 17/17; depois 18/18 |
| 52 requisições HTTP, original x novo | status, cabeçalhos e corpos idênticos (ignorados data, ID da requisição e tokens) |
| Banco criado pela versão antiga, aberto pela nova | nenhuma migração reaplicada |
| `db/schema.sql` x migrações | esquemas equivalentes |
| Chromium, 28 páginas em 390 e 1366 px | sem erros de script, sem 404, sem rolagem horizontal; diferença só no cronômetro de Missões |
| Cadastro, login, senha errada, sessão, logout, progresso em outro navegador | passaram |

Limites: não houve deploy real na Vercel nem acesso ao Supabase; as fontes do Google foram bloqueadas nas capturas; as fases foram jogadas pelos testes em DOM simulado, não no navegador real.

## 8. Pendências
1. Publicar um preview na Vercel e testar `/api/saude`, cadastro e login antes de promover para produção. Conferir se o projeto na Vercel usa a raiz do repositório.
2. Conferir qual `DATABASE_URL` é a correta e apagar `.env.server-antigo`. Ele não tinha `JWT_SECRET`; `CORS_ORIGINS`, `LIMIT_SECRET` e `DATABASE_SSL_CA` não são lidos pelo código.
3. Na Vercel, sessões e contadores de limite expirados não são apagados (a faxina só roda em `src/server.js`). Vale agendar uma limpeza.
4. Várias tabelas (`redefinicoes_senha`, `progresso_fases`, `transacoes` etc.) ainda não são usadas pela API. Mantidas.
5. As páginas estáticas não têm Content-Security-Policy (o Nexa Play tem). Exige testar fontes e estilos.
6. `referencia/` mantida no disco (Pesquisa e Sobre ainda não foram migradas) e adicionada ao `.gitignore`.
7. `server/node_modules` continua no histórico do Git.
