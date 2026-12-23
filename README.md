# Graphos

Laboratório interativo e trilha de aprendizagem de teoria dos grafos. Frontend estático em HTML, CSS e JavaScript (sem build) e API Express com PostgreSQL para contas e sincronização de progresso.

## Executar

Na raiz do projeto:

```sh
npm install
npm start          # site em http://localhost:8080 (funciona sem banco, em modo visitante)
npm test           # testes do frontend
```

Para usar contas, copie `.env.example` para `.env`, preencha e rode em outro terminal:

```sh
npm run start:api  # API em http://localhost:3000 (aplica as migrações ao subir)
npm run test:api   # exige TEST_DATABASE_URL apontando para um banco descartável
```

## Estrutura

```
api/        entradas serverless da Vercel (só reexportam src/vercel.js)
db/         migrations/ (versionadas) e schema.sql (informativo)
docs/       documentação
public/     tudo o que é publicado: index.html, paginas/, css/, js/, ferramentas/
scripts/    servidor local e executor de testes
src/        backend
  app.js, server.js, vercel.js
  config/  controllers/  middlewares/  models/  routes/  services/
tests/      frontend (*.test.mjs) e api/ (*.test.js)
```

Detalhes em `docs/arquitetura.md`, `docs/backend.md` e `docs/atividades.md`.
