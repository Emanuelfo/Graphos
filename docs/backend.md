# Backend (infraestrutura e contas)

Vercel publica `public/` e executa a API Express como função serverless em `api/[...path].js`; as rotas aninhadas de autenticação também são encaminhadas por `api/auth/[...path].js`. A API usa PostgreSQL no Supabase. A sessão autenticada é validada pelo cookie HttpOnly; o estado Graphos é sincronizado por conta, enquanto o modo visitante continua usando armazenamento local.

## Executar localmente
- Frontend: `npm ci && npm start` (porta 8080). Não precisa de backend.
- Banco: crie um PostgreSQL vazio e um segundo, com "test" no nome, para os testes.
- API: `cd server && npm ci`, copie `.env.example` para `.env`, depois `npm run migrate` e `npm start` (porta 3000).
- Testes da API: `TEST_DATABASE_URL=... npm test`. O esquema desse banco é apagado.

## Variáveis de ambiente (na Vercel ou no `.env` local)
| Nome | Uso |
|---|---|
| `NODE_ENV` | produção é ativada automaticamente na função Vercel |
| `DATABASE_URL` | conexão PostgreSQL (no Supabase, a do *session pooler*) |
| `DATABASE_SSL_CA` | certificado raiz do Supabase; obrigatório em produção |
| `LIMIT_SECRET` | 32+ bytes aleatórios, chave do HMAC do limite de requisições |
| `CORS_ORIGINS` | origens exatas, por exemplo `https://graphosweb.vercel.app` |
| `TRUST_PROXY` | número de proxies confiáveis |
| `PORT` | definida pelo servidor local |

O frontend chama `/api` na mesma origem. Os segredos da produção devem ser definidos em **Vercel > Settings > Environment Variables**, nunca versionados.

## Acesso e sincronização
`public/js/nucleo/conta.js` é o guardião central das páginas do app (`body[data-raiz]`). Ele valida o cookie no servidor antes de revelar a página. Sem sessão, redireciona ao login; o link “Continuar sem conta” ativa explicitamente o modo visitante nesta aba. Esse estado não autentica o usuário.

No login, o snapshot remoto substitui os dados Graphos locais da conta, mantendo o estado visitante separado. Um cadastro novo envia o progresso local inicial ao servidor. Alterações posteriores nas chaves Graphos permitidas são sincronizadas; visitantes continuam apenas no `localStorage`.

## Publicação
1. Supabase: obtenha a conexão PostgreSQL em **Connect** (para Vercel, prefira o *session pooler*) e o certificado raiz.
2. Vercel: importe o repositório com a raiz do projeto. `vercel.json` seleciona `public/` como saída estática e instala as dependências do servidor.
3. Configure `DATABASE_URL`, `DATABASE_SSL_CA`, `LIMIT_SECRET` e `CORS_ORIGINS` nas variáveis da Vercel para Production. Use `https://graphosweb.vercel.app` como origem. As migrações rodam na primeira chamada à API.
4. Publique e teste `/api/saude` e `/api/auth/sessao` pelo domínio do site. A primeira chamada à API aplica as migrações. Se a função não inicializar, a resposta permanece JSON e os logs da Vercel registram a etapa e o código técnico, sem valores de ambiente.

## Segurança preparada
- CORS por lista exata; escritas exigem `Origin` permitida e `X-Graphos-Request: 1`.
- Cookie: `HttpOnly`, `Secure` em produção, `SameSite=Lax`, `path=/api`. A função responde no mesmo domínio do frontend.
- RLS ligado em todas as tabelas, sem políticas: a chave pública do Supabase não lê nada.
- `GET` e `PUT /api/estado` exigem uma sessão válida e sincronizam somente as chaves Graphos permitidas para aquele usuário.
- `redefinicoes_senha` já existe para a recuperação futura.

## Banco
`server/migrations/*.sql`, aplicadas uma vez; nunca edite uma já aplicada. `estado_usuarios` mantém o snapshot JSON das chaves Graphos; cada linha pertence a um usuário e é apagada em cascata com ele.

## A validar na publicação
TLS com o certificado real do Supabase e os limites de execução da função Vercel.

## Contas
Páginas: `/paginas/entrar.html` e `/paginas/cadastro.html`.
API: `POST /api/auth/cadastro` `{usuario, email, senha}`, `POST /api/auth/entrar` `{login, senha}`, `GET /api/auth/sessao`, `POST /api/auth/sair`.
Senha com scrypt e sal; sessão de 7 dias em cookie HttpOnly (o banco guarda só o hash do token); 20 cadastros/logins por IP a cada 15 min.
Local: `npm start` na raiz repassa `/api` para `API_URL` (padrão `http://localhost:3000`); inclua `http://localhost:8080` em `CORS_ORIGINS`.
No modo visitante, progresso permanece apenas neste navegador. O login restaura o snapshot do servidor; ao criar uma conta sem snapshot, o progresso local inicial é enviado uma vez. Um snapshot já existente no servidor é a fonte de verdade.
