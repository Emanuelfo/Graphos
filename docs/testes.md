# Testes

`npm test` (Node 20+, sem navegador):
- 57 testes originais (lógica, Guarini, jornada, trilha), com apenas os caminhos de carga adaptados à nova estrutura. Resultados e asserções inalterados.
- testes novos de dados, migração, importação/exportação, trilha de 54 fases, seção 7, Meu Espaço, Missões e Laboratório (DOM simulado com `jsdom`);
- **testes de jogo das fases** (`fases-atividades`, `fases-licoes`, `progressao-completa`): abrem cada página de atividade, jogam pela interface (toques, campos, botões), recusam respostas erradas, conferem a conclusão, o XP, a persistência e o desbloqueio. O teste `progressao-completa` percorre as **54 fases em sequência**, passando o progresso de uma página para a seguinte pelo `localStorage`, e confere no fim 4.300 XP, 8 seções e todas as conquistas. Os roteiros vêm de `referencia/site-antigo/tests/e2e` e do robô `referencia/site-antigo/qa/licoes-check.py`, portados para o DOM simulado.

## Testes de navegador (E2E)
Os testes originais estão em `referencia/site-antigo/tests/e2e` e exigem Playwright + Chromium; eles cobrem as páginas do site antigo. **Não foram executados no ambiente de desenvolvimento desta etapa** (não havia Chromium nem acesso para baixá-lo). Os testes com `jsdom` validam montagem, estados e interação, mas **não** validam layout, CSS, rolagem nem responsividade. Para rodar os E2E originais: `cd referencia/site-antigo && npm ci && npx playwright install chromium && npm run test:e2e`.
