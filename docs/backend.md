# Backend (infraestrutura e contas)

Vercel publica `public/` e executa a API Express (`src/`) como função serverless em `api/[...path].js`; as rotas aninhadas de autenticação também são encaminhadas por `api/auth/[...path].js`. A API usa PostgreSQL no Supabase. A sessão autenticada é validada pelo cookie HttpOnly; o estado Graphos é sincronizado por conta, enquanto o modo visitante continua usando armazenamento local.

## Executar localmente
- Frontend: `npm ci && npm start` (porta 8080). Não precisa de backend.
- Banco: crie um PostgreSQL vazio e um segundo, com "test" no nome, para os testes.
- API: na raiz, copie `.env.example` para `.env`, depois `npm run migrate` e `npm run start:api` (porta 3000).
- Testes da API: `TEST_DATABASE_URL=... npm run test:api`. O esquema desse banco é apagado.

## Variáveis de ambiente (na Vercel ou no `.env` local)
| Nome | Uso |
|---|---|
| `NODE_ENV` | produção é ativada automaticamente na função Vercel |
| `DATABASE_URL` (`database_url` também aceito) | conexão PostgreSQL (no Supabase, a do *session pooler*) |
| `DATABASE_SSL_CA` | certificado CA do Supabase (PEM), usado para validar a conexão TLS |
| `JWT_SECRET` (`jwt_secret` também aceito) | segredo aleatório com pelo menos 32 bytes; dele é derivada uma chave exclusiva para o limitador de requisições |
| `VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL` | domínios fornecidos automaticamente pela Vercel e usados para validar a origem |

O backend mantém sessões opacas no banco e **não emite JWTs**; `JWT_SECRET` é usado como chave-mestra, não para assinar tokens. Em produção, a conexão PostgreSQL usa TLS com validação do certificado; no Supabase, informe a CA em `DATABASE_SSL_CA`. O frontend chama `/api` na mesma origem; em desenvolvimento, origens HTTP de loopback são aceitas. Os segredos da produção devem ser definidos em **Vercel > Settings > Environment Variables**, nunca versionados.

## Acesso e sincronização
`public/js/nucleo/conta.js` é o guardião central das páginas do app (`body[data-raiz]`). Ele valida o cookie no servidor antes de revelar a página. Sem sessão, redireciona ao login; o link “Continuar sem conta” ativa explicitamente o modo visitante nesta aba. Esse estado não autentica o usuário.

No login, o snapshot remoto substitui os dados Graphos locais da conta, mantendo o estado visitante separado. Um cadastro novo envia o progresso local inicial ao servidor. Alterações posteriores nas chaves Graphos permitidas são sincronizadas; visitantes continuam apenas no `localStorage`.

## Publicação
1. Supabase: obtenha a conexão PostgreSQL em **Connect** (para Vercel, prefira o *session pooler*).
2. Vercel: importe o repositório com a raiz do projeto. `vercel.json` seleciona `public/` como saída estática, desativa a detecção de framework, instala só as dependências de produção e inclui `db/migrations/` na função.
3. Configure `DATABASE_URL`, `DATABASE_SSL_CA` e `JWT_SECRET` nas variáveis da Vercel para Production. A origem principal `https://graphosweb.vercel.app` e os domínios Vercel são reconhecidos sem configuração adicional. As migrações rodam na primeira chamada à API.
4. Publique e teste `/api/saude` e `/api/auth/sessao` pelo domínio do site. A primeira chamada à API aplica as migrações. Se a função não inicializar, a resposta permanece JSON e os logs da Vercel registram a etapa e o código técnico, sem valores de ambiente.

## Segurança preparada
- Origens de produção limitadas ao domínio Graphos e aos domínios Vercel; em desenvolvimento, somente loopback HTTP. Escritas exigem `Origin` permitida e `X-Graphos-Request: 1`.
- Cookie: `HttpOnly`, `Secure` em produção, `SameSite=Lax`, `path=/api`. A função responde no mesmo domínio do frontend.
- RLS ligado em todas as tabelas, sem políticas: a chave pública do Supabase não lê nada.
- `GET` e `PUT /api/estado` exigem uma sessão válida e sincronizam somente as chaves Graphos permitidas para aquele usuário.
- `redefinicoes_senha` já existe para a recuperação futura.

## Banco
`db/migrations/*.sql`, aplicadas uma vez; nunca edite uma já aplicada. `estado_usuarios` mantém o snapshot JSON das chaves Graphos; cada linha pertence a um usuário e é apagada em cascata com ele.

## Sincronização ao abrir a página
`conta.js` compara o snapshot do servidor com o que estava salvo quando a página abriu. O que a própria página grava durante o carregamento (ex.: `graphos.cavalo`) é enviado ao servidor, sem recarregar.

## A validar na publicação
Conexão TLS ao Supabase validada pela CA informada em `DATABASE_SSL_CA` e os limites de execução da função Vercel.

## Ranking
`GET /api/ranking` é público e devolve `{top, voce}` (até 50), só com `posicao`, `usuario`, `fases`, `ofensiva` e `voce`. Todas as contas participam; quem tem zero fases não aparece.

Ordem: mais fases; maior ofensiva atual; conta mais antiga (menor id). A tabela `ranking` (migração 004) é um resumo recalculado na consulta, só para estados alterados. "Hoje" segue o horário de Brasília. Se as regras de cálculo mudarem, apague as linhas de `ranking` para recalcular.

O progresso vem do navegador. O servidor descarta fases fora do catálogo ou da sequência e dias futuros ou anteriores a 2026, mas **não impede** progresso forjado de forma coerente. Não use o ranking para nota ou prêmio.

## Contas
Páginas: `/paginas/entrar.html` e `/paginas/cadastro.html`.
API: `POST /api/auth/cadastro` `{usuario, email, senha}`, `POST /api/auth/entrar` `{login, senha}`, `GET /api/auth/sessao`, `POST /api/auth/sair`.
Senha com scrypt e sal; sessão de 7 dias em cookie HttpOnly (o banco guarda só o hash do token); 20 cadastros/logins por IP a cada 15 min.
Local: `npm start` na raiz repassa `/api` para `API_URL` (padrão `http://localhost:3000`); origens HTTP de loopback são permitidas em desenvolvimento.
No modo visitante, progresso permanece apenas neste navegador. O login restaura o snapshot do servidor; ao criar uma conta sem snapshot, o progresso local inicial é enviado uma vez. Um snapshot já existente no servidor é a fonte de verdade.
