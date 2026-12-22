# Extração do núcleo matemático

Cada arquivo de `js/nucleo/` e `js/dados/` foi obtido **cortando** o arquivo original do site antigo na fronteira entre lógica e interface. As linhas mantidas não foram editadas; cada arquivo traz no topo a origem e o intervalo.

| Novo arquivo | Origem (site antigo) | Linhas | O que ficou de fora (interface, para etapas futuras) |
|---|---|---|---|
| `nucleo/base.js` | `main.js` | 63–131 | casca de navegação, toasts, viewport SVG, exportações |
| `nucleo/regras.js` | `regras.js` | 1–71 | página "Regras" |
| `nucleo/grafo.js` | `grafo.js` | 1–48 | página "Grafo" |
| `nucleo/analise.js` | `analise.js` | 1–20 (+ exposição de `G.matrixText`) | página "Análise" |
| `nucleo/solucao.js` | `solucao.js` | 1–55 | página "Solução" e player |
| `nucleo/geometria.js` | `geometria.js` | 1–102 | `render` do SVG e página "Geometria" |
| `nucleo/jogo.js` | `jogo.js` | 1–195 | — |
| `nucleo/metas.js` | `jogo.js` | 197–258 | `say`, `labels`, `marks`, resumo no cabeçalho |
| `nucleo/combinatoria.js` | `combinatoria.js` | 1–115 | tela da atividade |
| `nucleo/guarini.js` | `guarini-nucleo.js` | inteiro | — |
| `nucleo/jornada.js` | `jornada.js` | motor (validação, migração, `create`, integração) | — |
| `dados/jornada.js` | `jornada.js` | seções, fases, conquistas, tabelas de migração | — |
| `dados/licoes.js` | `licao-dados.js` | inteiro | motor das lições (`licao.js`) |
| `dados/exemplos.js` | `exemplos.js` | 1–18 | `loadExample` (grava e navega) |
| `dados/caminhos-niveis.js`, `dados/troca-presets.js` | `caminhos.js`, `troca.js` | 1–13, 1–14 | tela das atividades |

Mudanças deliberadas (únicas alterações de comportamento):
1. `nucleo/jornada.js`: antes de qualquer leitura/migração, grava **uma única vez** a cópia `graphos.jornada.copia` com o texto exatamente como foi lido.
2. `nucleo/analise.js`: `G.matrixText` passa a ser exposta (antes era privada à página).
3. Na separação dados × motor, as tabelas `OLD_TO_NEW`, `SWAP` e `LEGACY_WORLDS` foram movidas para `dados/jornada.js` sem alteração.

O código original completo do site anterior não é mantido neste repositório; os módulos extraídos e descritos acima permanecem no projeto.
