# Testes do Graphos

## Como executar

| Comando | O que faz |
|---|---|
| `npm test` | Testes unitários da lógica (jornada, regras, grafos). Rodam só com Node. |
| `npm run check` | Verificação estática: scripts parseiam, referências locais existem, sem IDs HTML duplicados. |
| `npm run test:e2e` | Testes de navegador (Playwright + Chromium) em `tests/e2e/`. |

## Testes de navegador (E2E)

`tests/e2e/harness.mjs` sobe `scripts/serve.mjs` numa porta livre e abre **um contexto novo por teste**:
o `localStorage` começa vazio e o progresso do estudante real nunca é lido nem alterado. Quando o teste
precisa de fases anteriores concluídas, o progresso é semeado apenas naquele contexto (`done: upTo("3.4")`).

Cobertura atual (36 testes, 10 arquivos):

- **Explorar** (`explorar`): as cinco etapas (vértice, aresta, adjacência, caminho, distância), com respostas erradas, salto ilegal e "não existe caminho" recusado.
- **Peças**, **Caminhos**, **Hipóteses**, **Combinatória**, **Redes** (3 desafios) e **Troca de cavalos** (etapas 1 a 4): erro, acerto, avanço, conclusão e registro da fase.
- **Bancadas**:
  - Estrutura: criar tabuleiro, dimensões inválidas, ativar/remover/restaurar casas, modo cavalos, texto válido e inválido, tabuleiro aleatório e persistência.
  - Regras: casas ligadas pela regra do cavalo.
  - Grafo: seleção pelo desenho e pela lista, grau e vizinhos, e aviso de componentes isolados.
  - Geometria: cruzamentos por disposição (grade 35, círculo 40, forças 0) e persistência.
  - Análise: propriedades, caminho mínimo e "não há caminho".
  - Solução: estado vazio com saída real, 16 movimentos e o player.
- **Estados alternativos**: armazenamento indisponível (trilha, Progresso e atividade), sem falso alarme, estado vazio, bloqueio de fase, ausência do `gsap`, estado "Calculando…".
- **Interação**: o layout não se desloca quando aparece o feedback, e o aviso de conclusão não intercepta o toque.
- **Progresso**: diálogo próprio de apagar (cancelar, Esc, confirmar).
- **Menu "Mais"** e **navegação** entre as quatro áreas em desktop e celular.

### Requisitos e limitações

- É preciso ter o pacote `playwright` (local ou global) e um Chromium instalado. Sem eles os testes E2E são
  marcados como **skip** (não falham), e o motivo aparece na saída.
- Só o Chromium é testado. Não há testes automatizados em Firefox/Safari, com leitor de tela ou em aparelhos reais.
- A inspeção visual (desktop, tablet, celular) foi feita manualmente por capturas de tela; **não há testes de regressão visual**.
- **Limitação conhecida (Caminhos):** ao vencer um nível aparece, além da mensagem, o bloco de explicação da busca em largura; isso cresce o cartão e reduz o tabuleiro em cerca de 15% no celular. Durante as jogadas o layout é estável (coberto por teste). Verificação manual: vencer um nível e conferir o tabuleiro.
- **Falhas de carregamento:** só o `gsap` (recurso opcional) é testado ausente. Os scripts próprios do Graphos (`jornada.js` etc.) são obrigatórios; sem eles a página não funciona, e esse caso não tem tratamento nem teste.
- **Armazenamento indisponível** é simulado por `Storage.prototype` que lança erro (`SecurityError`). Cota esgotada não é simulada.
- **Animações do player da Solução** (reprodução automática por tempo) não são testadas; só os passos manuais.
- **Verificação manual necessária:** aparência (hierarquia, espaçamento, contraste) em tablet e celular. Foi feita por capturas de tela a cada rodada, mas não é automatizável aqui.
