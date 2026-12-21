# Inventário da reformulação (estado atual)

Legenda — **Mudança**: *estrutural* = marcação/comportamento/organização mudaram; *CSS estrutural* = layout reorganizado só por CSS;
*global* = apenas o sistema visual compartilhado (`css/graphos-ui.css`).
**Visual**: inspeção por captura de tela (D = desktop, T = tablet retrato/paisagem, M = celular). **Teste**: E2E com interação real.
"medido" = só medições/varredura (sem olhar a tela). "—" = não feito.

## Páginas (19 arquivos HTML)

| Página | Mudança | Visual | Teste funcional |
|---|---|---|---|
| `index.html` (Trilha) | CSS estrutural (banner da próxima fase, nós, painel, rótulos em uma linha) + título acessível | D, T, M | estados (vazio, bloqueio, armazenamento), navegação |
| `trilha.html` | redirecionamento, sem interface | — | — |
| `sobre.html` (Home) | global (já tinha estrutura própria; revisada, não refeita) | D, M (rolando); T só medido | `gsap` ausente |
| `explorar.html` | casca de resolução (já existia) + estilo + largura da área da atividade | D, M; T retrato visto *antes* da correção de largura (depois: medido) | 5 etapas |
| `pecas.html` | **estrutural** (casca, controles junto ao tabuleiro) | D, T; M medido | etapas 1–2 |
| `caminhos.html` | **estrutural** (casca, níveis na ajuda) | D, M, T | nível, avanço |
| `troca.html` | **estrutural** (casca, 4 etapas) | D, M, T retrato; paisagem após ajuste: medido | etapas 1–4 |
| `laboratorio.html` (Hipóteses) | **estrutural** (casca, previsão junto ao tabuleiro) | M; D e T medidos | erro/acerto/conclusão |
| `combinatoria.html` | **estrutural** (2 etapas na mesma tela) | D, M; T medido | bloqueio e fluxo completo |
| `redes.html` | **estrutural** (casca, 3 redes) + **botão "Conferir trajeto" (correção)** | D, T; M só medido | 3 redes |
| `lab.html` (hub) | **estrutural** (cartões → catálogo em lista) | D, T retrato, M (paisagem: medido) | só via navegação |
| `pesquisa.html` | estrutural leve (legenda, selos, índice) | D, T, M | — (conteúdo estático) |
| `progresso.html` | CSS estrutural (ação principal no topo) + aviso de armazenamento + diálogo de apagar | D, M; T medido | apagar, vazio, armazenamento |
| `estrutura.html` | estrutural leve (dica destacada) + correção de restaurar casa | D, T; M só em miniatura | 3 testes |
| `regras.html` | estrutural leve (resultado primeiro) | D, T; M só em miniatura | 1 teste |
| `grafo.html` | estrutural leve (leitura do vértice) | D, T; M só em miniatura | 1 teste |
| `geometria.html` | CSS estrutural (ordem em telas estreitas) | D, T retrato, M; paisagem — | 1 teste |
| `analise.html` | estrutural leve (interação antes das estatísticas) | D, T retrato, M; paisagem — | 1 teste |
| `solucao.html` | estrutural leve (estado vazio com ação real, título) | D, T retrato, M | 1 teste |

## Componentes compartilhados

| Componente | Mudança | Visual | Teste |
|---|---|---|---|
| Barra lateral (desktop) / barra inferior (celular) | estrutural | D, T, M | navegação pelas 4 áreas |
| Menu "Mais" (agora também no desktop) | **estrutural (correção)** | D, T, M | abre/fecha, Sobre e animações acessíveis |
| Casca de resolução (`resolver.js`) | reaproveitada em 7 atividades; espaço de feedback reservado | todas as atividades | via atividades |
| Folha de ajuda da casca (`#sv-sheet`) | global | **não revisada visualmente** | **não testada** |
| Diálogo de confirmação, aviso de ambiente, toast | novos/ajustados | D, M (aviso, diálogo não visto em captura) | apagar progresso, aviso, toast |

## Correções de comportamento encontradas pelos testes

1. Rede social: não havia como conferir o trajeto por toque (fase 5.3 inconcluível).
2. Casas removidas não podiam ser restauradas por clique/toque (só teclado).
3. Aviso "Armazenamento indisponível" nunca aparecia na primeira tela (e ficava dentro de um bloco recolhido no Progresso).
4. "Mais" inacessível no desktop (Sobre e "Reduzir animações" sem caminho).
5. Tabuleiro encolhia ao aparecer o primeiro feedback (alvo se movia sob o dedo).
6. O toast de conclusão interceptava toques sobre o tabuleiro.
7. Título principal da trilha removido da árvore de acessibilidade.

## Pendências reais

- Folha de ajuda das atividades: sem revisão visual nem teste.
- Tablet: Hipóteses, Combinatória, Progresso, Geometria/Análise (paisagem) e Explorar/Troca depois das últimas correções foram só medidos.
- Caminhos: ao vencer, o tabuleiro reduz ~15% no celular (ver `docs/testes.md`).
- Sem testes de regressão visual, de leitor de tela, nem em Firefox/Safari/aparelhos reais.
- Scripts próprios ausentes (`jornada.js` etc.) não têm tratamento.
