# Testes

`npm test` (Node 20+, sem navegador):
- 57 testes originais (lógica, Guarini, jornada, trilha), com apenas os caminhos de carga adaptados à nova estrutura. Resultados e asserções inalterados.
- testes novos de dados, migração, importação/exportação, trilha de 54 fases, seção 7, exportar/importar, Missões e Laboratório (DOM simulado com `jsdom`);
- **testes de jogo das fases** (`fases-atividades`, `fases-licoes`, `progressao-completa`): abrem cada página de atividade, jogam pela interface (toques, campos, botões), recusam respostas erradas, conferem a conclusão, o XP, a persistência e o desbloqueio. O teste `progressao-completa` percorre as **54 fases em sequência**, passando o progresso de uma página para a seguinte pelo `localStorage`, e confere no fim 4.300 XP, 8 seções e todas as conquistas. Os roteiros dos testes de navegador antigos foram adaptados ao DOM simulado.

## Testes da API
`npm run test:api` (`tests/api/`), com um PostgreSQL descartável em `TEST_DATABASE_URL` (o nome precisa conter "test"; o esquema é apagado).

## Testes de navegador (E2E)
O arquivo histórico com os testes E2E do site anterior foi removido do repositório. Os testes com `jsdom` validam montagem, estados e interação, mas **não** validam layout, CSS, rolagem nem responsividade.
