# Backend (infraestrutura e contas)

Vercel publica `public/` e executa a API Express como função serverless em `api/[...path].js`. A API usa PostgreSQL no Supabase. Há cadastro e login; o progresso ainda não sincroniza e continua local.

## Executar localmente
- Frontend: `npm ci && npm start` (porta 8080). Não precisa de backend.
- Banco: crie um PostgreSQL vazio e um segundo, com "test" no nome, para os testes.
- API: `cd server && npm ci`, copie `.env.example` para `.env`, depois `npm run migrate` e `npm start` (porta 3000).
- Testes da API: `TEST_DATABASE_URL=... npm test`. O esquema desse banco é apagado.

## Variáveis de ambiente (na Vercel ou no `.env` local)
| Nome | Uso |
|---|---|
| `NODE_ENV` | `production` no Render |
| `DATABASE_URL` | conexão PostgreSQL (no Supabase, a do *session pooler*) |
| `DATABASE_SSL_CA` | certificado raiz do Supabase; obrigatório em produção |
| `LIMIT_SECRET` | 32+ bytes aleatórios, chave do HMAC do limite de requisições |
| `CORS_ORIGINS` | origens exatas, por exemplo `https://graphosweb.vercel.app` |
| `TRUST_PROXY` | número de proxies confiáveis (ver abaixo) |
| `PORT` | definida pelo Render |

O frontend chama `/api` na mesma origem. Os segredos da produção devem ser definidos em **Vercel > Settings > Environment Variables**, nunca versionados.

## Publicação
1. Supabase: obtenha a conexão PostgreSQL em **Connect** (para Vercel, prefira o *session pooler*) e o certificado raiz.
2. Vercel: importe o repositório com a raiz do projeto. `vercel.json` seleciona `public/` como saída estática e instala as dependências do servidor.
3. Configure `DATABASE_URL`, `DATABASE_SSL_CA`, `LIMIT_SECRET` e `CORS_ORIGINS` nas variáveis da Vercel para Production. Use `https://graphosweb.vercel.app` como origem. As migrações rodam na primeira chamada à API.
4. Publique e teste `/api/saude` pelo domínio do site.

## Segurança preparada
- CORS por lista exata; escritas exigem `Origin` permitida e `X-Graphos-Request: 1`.
- Cookie: `HttpOnly`, `Secure` em produção, `SameSite=Lax`, `path=/api`. A função responde no mesmo domínio do frontend.
- RLS ligado em todas as tabelas, sem políticas: a chave pública do Supabase não lê nada.
- `redefinicoes_senha` já existe para a recuperação futura.

## Banco
`server/migrations/*.sql`, aplicadas uma vez; nunca edite uma já aplicada. Tabelas filhas apagam em cascata com `usuarios`.

## A validar na publicação
TLS com o certificado real; `TRUST_PROXY` atrás de Netlify + Render (com valor errado o limite agrupa usuários ou aceita IP forjado); tempo de partida do Render frente ao limite do repasse do Netlify.

## Contas
Páginas: `/paginas/entrar.html` e `/paginas/cadastro.html`.
API: `POST /api/auth/cadastro` `{usuario, email, senha}`, `POST /api/auth/entrar` `{login, senha}`, `GET /api/auth/sessao`, `POST /api/auth/sair`.
Senha com scrypt e sal; sessão de 7 dias em cookie HttpOnly (o banco guarda só o hash do token); 20 cadastros/logins por IP a cada 15 min.
Local: `npm start` na raiz repassa `/api` para `API_URL` (padrão `http://localhost:3000`); inclua `http://localhost:8080` em `CORS_ORIGINS`.
Fora desta versão: recuperação de senha, verificação de e-mail e sincronização do progresso.
