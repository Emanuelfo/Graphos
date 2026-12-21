# Sistema de fases: atividades da trilha

As 54 fases abrem em `paginas/fases/` (uma página por tipo de atividade, escolhida pelo campo `page` dos dados):

| Página | Fases | Origem (site antigo) |
|---|---|---|
| `licao.html` | 36 lições guiadas (105 etapas) | `licao.js` + `licao-dados.js` |
| `explorar.html` | 3.1, 3.2, 3.4, 4.1, 4.4 | `explorar.js` |
| `caminhos.html` | 4.3, 4.5 | `caminhos.js` |
| `pecas.html` | 4.6 | `pecas.js` |
| `redes.html` | 4.7, 4.8, 4.9 | `redes.js` |
| `troca.html` | 6.4, 6.7, 7.7, 8.5 | `troca.js` |
| `laboratorio.html` | 8.1, 8.2 | `laboratorio.js` |
| `combinatoria.html` | 8.3 | `combinatoria.js` |

## Como funciona
1. Na trilha (`index.html`), tocar num vértice de fase liberada e ainda não concluída (mesmo que já iniciada) entra direto em `paginas/fases/<atividade>.html?fase=<id>`. Numa fase concluída, uma janela pergunta se deseja refazê-la (**Cancelar** ou **Refazer fase**; sem XP de novo). Numa fase bloqueada, a janela diz o que concluir antes.
2. `ui/fase.js` lê a fase pedida e **bloqueia** a atividade se o progresso salvo não a liberou (o bloqueio vem do motor, não do desenho).
3. A atividade valida a resposta com a lógica matemática (`js/nucleo/`) e envia **evidências** ao motor (`Graphos.jornada.evidence`). Quando todas as evidências da fase chegam, o motor registra a conclusão, concede o XP uma única vez, libera a seguinte e avalia conquistas.
4. O botão principal volta ao mapa. Tudo fica no `localStorage` (`graphos.jornada`).
5. Com `?livre=1` a mesma atividade vira ferramenta do Laboratório: sem XP, sem bloqueio, sem alterar a trilha (os módulos do Laboratório já linkam essas ferramentas).

## O que veio do site antigo sem alteração de lógica
`js/ui/atividades/*.js`, `js/ui/fase.js`, `js/ui/resolver.js` e `js/ui/jogo-ui.js` são cópias dos arquivos antigos. `js/ui/shell.js` reúne, também sem alteração de lógica, os auxiliares que as atividades esperavam do antigo `main.js` (viewport SVG com zoom e arraste, tabuleiro, peça do cavalo, ícones, `G.href`, modo livre).

## O que foi adaptado
- **Visual:** `css/legado/` são as folhas antigas; `css/legado-identidade.css` troca as variáveis de cor pelas da identidade atual (azul-escuro `#161d28`, rosa `#e12ca9`), usa a fonte Outfit e fixa o tema escuro. A navegação lateral/inferior atual substitui o cabeçalho antigo; durante um desafio ela se esconde (como no antigo, a saída é o X).
- **Links:** `G.href` traduz os destinos antigos (`index.html`, `lab.html`, `progresso.html`) para o novo mapa de páginas. Links de contexto para páginas ainda não migradas (bancada de 6 etapas, Pesquisa) são removidos dos dados em tempo de execução, para não haver link quebrado.
- **GSAP removido:** a transição animada entre tabuleiro e grafo (`morphSvg`) agora é imediata; o restante não dependia dele.

## Limitações conhecidas
- Pesquisa, Sobre e as etapas da bancada (Estrutura, Regras, Grafo, Geometria, Análise, Solução) ainda não foram migradas; seus links de contexto nas fases ficam ocultos.
- O visual das atividades usa as folhas antigas recoloridas. Não houve conferência em navegador real (ver `docs/testes.md`).
