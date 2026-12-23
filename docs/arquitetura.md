# Arquitetura do Graphos (nova versão)

Três camadas, que não se misturam:

| Camada | Pasta | O que contém | Pode tocar no DOM? |
|---|---|---|---|
| Lógica matemática e motor | `public/js/nucleo/` | Grafo, regras das peças, análise, busca de soluções, Guarini, combinatória, motor da jornada (XP, desbloqueio, migração) e importação do progresso | Não (exceto eventos de aviso) |
| Dados educacionais | `public/js/dados/` | 8 seções e 54 fases, conquistas, lições (105 etapas), exemplos, níveis, presets, apresentação da trilha | Não |
| Interface | `public/js/paginas/`, `public/js/componentes.js`, `public/css/`, `public/paginas/` | Montagem das telas, navegação, janelas | Sim |

O projeto é um frontend estático: `public/` é a raiz de publicação e contém somente os arquivos servidos ao navegador. Testes, documentação, scripts de desenvolvimento e a versão histórica ficam na raiz do projeto. Não há etapa de build. O backend (contas e sincronização) fica em `src/`; ver "Backend" abaixo.

Namespace único `window.Graphos` (como no site antigo). Ordem de carga em cada página: `public/js/icones.js` → `public/js/dados/modulos.js` → `public/js/componentes.js` → `public/js/dados/jornada.js` → `public/js/nucleo/jornada.js` → dados de apresentação → script da página.

## Backend

Fluxo de uma requisição: `routes/` → `middlewares/` → `controllers/` → `services/` → `models/`.

| Pasta | Conteúdo |
|---|---|
| `src/config/` | variáveis de ambiente e conexão com o banco |
| `src/routes/` | endereços e a ordem dos middlewares |
| `src/middlewares/` | origem/CSRF, limite de requisições, exigência de sessão |
| `src/controllers/` | leitura da requisição e montagem da resposta |
| `src/services/` | regras de conta, validação do estado, token de sessão, migrações |
| `src/models/` | modelos Sequelize e repositório de dados |

## Fluxo da trilha
`public/js/dados/jornada.js` (fases) → `public/js/nucleo/jornada.js` (estado, XP, desbloqueio, `localStorage`) → `public/js/paginas/home.js` (desenha). A interface nunca calcula XP nem desbloqueio; só consulta `Graphos.jornada` (`status`, `next`, `have`, `summary`…).

## Preparação para a Comunidade (futuro)
A estrutura de páginas já existe. Para publicar grafos, desafios, experimentos e descobertas sem reescrever o resto:
1. Tudo o que um estudante cria é serializável (o projeto da bancada `graphos.projeto` já é JSON puro).
2. Quando houver contas, a publicação passa por um único "repositório" com a interface `listar(tipo)`, `obter(id)`, `publicar(tipo, conteúdo)`, `reagir(id)`. A implementação inicial pode ser local; a futura, uma API. Páginas e componentes só falam com essa interface.
3. Ranking e Comunidade dependem do mesmo requisito: identidade de usuário e dados compartilhados. Até lá, ficam como espaços reservados.

## Barra superior (Ofensiva | GCoins | Mais)
Presente em todas as páginas, exceto o player das aulas (`css/barra-superior.css`, `js/ui/barra-superior.js`, carregada logo após `componentes.js`). A interface só desenha; os dados vêm do núcleo:
- `js/nucleo/atividade.js` (`Graphos.atividade`): dias de estudo e ofensiva. O motor da jornada chama `registrar()` a cada evidência real (nunca no modo livre); também contam os dias de fases concluídas, exceto as migradas (`legacy`). Chave `graphos.atividade`.
- `js/nucleo/carteira.js` (`Graphos.carteira`): GCoins. O saldo é sempre a soma do extrato; `creditar` / `debitar` recusam valores inválidos e saldo negativo, e `chave` evita crédito duplicado. Chave `graphos.carteira`.
- Eventos `graphos:atividade` e `graphos:carteira` mantêm a barra sincronizada; `storage` cobre outras abas.
- Menu Mais: só três itens, Configurações (`paginas/configuracoes.html`), Ajuda (`paginas/ajuda.html`) e Sair da conta.
  - Configurações guarda preferências em `js/nucleo/preferencias.js` (`Graphos.preferencias`, chave `graphos.config`); hoje existe uma, reduzir animações, aplicada em todas as páginas via `data-motion="reduce"`.
  - Ajuda lê os números da jornada e da economia, sem repetir valores no texto.
  - Sair da conta aparece como "Em breve" porque o Graphos ainda não tem contas. Quando houver login, basta definir `Graphos.conta.sair()` e o item passa a funcionar sem mudar a barra.

Pendente (decisões de produto ou de backend): a loja, e mover ofensiva e carteira para o servidor quando houver contas. Exportar/importar progresso ainda não inclui `graphos.carteira` nem `graphos.atividade`.

## Economia de GCoins
Quem decide quando e quanto o estudante ganha é `js/nucleo/economia.js`. Os valores ficam num único arquivo, `js/dados/economia.js` (`GraphosEconomiaDados.RECOMPENSAS`, congelado); rebalancear é editar só ali (0 desativa a recompensa). O módulo não guarda saldo nem estado: só chama `Graphos.carteira.creditar({ valor, motivo, chave })`, e é o único chamador dele (um teste garante). Não existe compra de GCoins com dinheiro real nesta versão.

### Tabela de recompensas
| Evento | GCoins | Chave de idempotência |
|---|---|---|
| Concluir uma fase (primeira conclusão) | 10 | `fase:<id>` (ex.: `fase:1.1`) |
| Concluir uma seção | 30 | `secao:<id da seção>` (ex.: `secao:fundamentos`) |
| Concluir a trilha (todas as seções) | 100 | `mundo:trilha` |
| Ofensiva de 3 dias | 15 | `ofensiva:3` |
| Ofensiva de 7 dias | 40 | `ofensiva:7` |
| Ofensiva de 14 dias | 75 | `ofensiva:14` |
| Ofensiva de 30 dias | 200 | `ofensiva:30` |
| Ofensiva de 60 dias | 350 | `ofensiva:60` |
| Ofensiva de 100 dias | 600 | `ofensiva:100` |
| Ofensiva de 365 dias | 2.000 | `ofensiva:365` |

Total possível: 54 fases (540) + 8 seções (240) + trilha (100) + ofensivas (3.280) = 4.160 GCoins.

Sobre os nomes: a trilha tem só dois níveis acima da fase. As 8 `WORLDS` aparecem na interface como "Seção N" e o motor as chama de "mundo" (evento `mundo`). Por isso "seção" (30) vale para cada uma delas, e "mundo" (100) foi associado à trilha completa. Se "mundo" deve significar outra coisa, a mudança é a condição `mundo:trilha` em `conciliar()`.

### Regras de concessão
- Fase, seção e trilha pagam apenas na primeira conclusão; marcos de ofensiva pagam uma vez cada. Vale a maior ofensiva já alcançada.
- Repetir fases (revisão) não paga. Perder a ofensiva ou reiniciar o progresso da jornada não retira moedas: a economia só credita, e a loja (futura) é a única que vai debitar.
- Modo livre (`?livre=1`): nada é concedido.
- Valores da configuração precisam ser inteiros positivos; qualquer outra coisa desativa aquela recompensa.

### Idempotência
Cada recompensa tem uma chave fixa (tabela acima) e a carteira recusa a mesma chave duas vezes (`erro: "duplicado"`). A chave fica no extrato da carteira, não na jornada: refazer fases, reiniciar a jornada, recarregar a página ou conciliar várias vezes nunca repete crédito. Todo crédito tem chave.

### Integração entre fases, ofensiva e carteira
1. O motor da jornada (`nucleo/jornada.js`) conclui fases e emite `graphos:jornada`; cada evidência real também chama `Graphos.atividade.registrar()`, que emite `graphos:atividade` quando o dia é novo.
2. A economia escuta os dois eventos e, quando cada página carrega, roda `conciliar()`.
3. `conciliar()` não olha o evento: deriva tudo do estado atual (fases feitas via `jornada.isDone`, seções via `worldDone`, maior ofensiva via `atividade.ofensiva().recorde`) e credita o que ainda não tem chave no extrato. Assim, evento perdido ou progresso anterior à economia é pago uma única vez, na próxima conciliação.
4. `Graphos.carteira.creditar` emite `graphos:carteira` e a barra superior atualiza o saldo. Antes de creditar, relê o extrato salvo para não sobrescrever o que outra aba tenha gravado.

Carregada em toda página que carrega o motor da jornada (`dados/economia.js` e `nucleo/economia.js`, logo depois de `nucleo/jornada.js`).

### Limitações do armazenamento local
- Os dados ficam no `localStorage` do navegador (`graphos.carteira`, `graphos.atividade`, `graphos.jornada`): trocar de navegador ou dispositivo, ou limpar os dados do site, perde a carteira e a ofensiva (parte da ofensiva volta pelas fases concluídas, se a jornada for importada).
- Não há autoridade externa: quem edita o `localStorage` ou importa um progresso com fases concluídas recebe as moedas correspondentes. O saldo sempre se deriva do extrato, e valores incoerentes são descartados ao carregar, mas isso não impede um extrato fabricado. A economia só é confiável de verdade com servidor e contas.
- Duas abas escrevendo ao mesmo tempo: cada gravação reescreve o extrato inteiro. A relitura antes de creditar reduz a janela, mas não a elimina.
- Se o armazenamento recusar gravação (modo privado, cota), o saldo vale só enquanto a página estiver aberta.
- O extrato é compactado acima de 2.000 transações (as mais antigas viram um "Saldo anterior"); como a economia gera poucas dezenas de créditos no total, isso só importa quando a loja existir.

## Estado das migrações
Concluído: núcleo matemático, motor e dados da jornada, trilha visual (54 fases), **as 54 fases jogáveis** (ver `atividades.md`), Missões (conquistas), Meu Espaço (progresso, exportar/importar) e ferramentas livres ligadas ao Laboratório.
Migrada como experimento guiado: a bancada de 6 etapas (ver "Experimento Cavalos de Guarini"). Pesquisa e Sobre ainda estão pendentes; os arquivos originais do site anterior não são mantidos neste repositório.

## Experimento Cavalos de Guarini

`paginas/experimento-guarini.html` (Laboratório), com `js/nucleo/experimento.js` (estado, requisitos, busca; sem DOM), `js/paginas/experimento.js` (interface) e `css/experimento.css`.

- **Reaproveitado:** `base.js`, `regras.js`, `grafo.js`, `geometria.js`, `analise.js`, `guarini.js` (busca exata) e `ui/shell.js` (tabuleiro, zoom, peça).
- **Ajustes no núcleo:** `G.salto(a, b)` em `regras.js`; `cfg.entre` em `guarini.js` (torre, bispo e dama não atravessam peças) e teto de estados conferido dentro de cada camada.
- **Salvamento:** chave `graphos.projeto`, já sincronizada com a conta e incluída na exportação; o andamento fica em `p.exp`. Sem conta, fica só no navegador. A página espera `Graphos.conta.pronto` antes de ler. Um projeto do site antigo é aproveitado e começa na etapa 1.
- **Liberação:** `exp.liberada` (1 a 7). Voltar só consulta; mudar o tabuleiro reabre desde a etapa 1, mudar a regra desde a 2, preservando o que continua válido. Mudar só os cavalos descarta a solução.
- **Limites:** tabuleiro de 2 × 2 a 8 × 8, até 4 cavalos por cor, busca de até 200 mil posições (acima disso a tela avisa). Há um experimento salvo por vez.
- Não carrega o motor da jornada: não gera XP, GCoins, missões nem ofensiva.

## Mapa: identificação das seções

- Há um único painel fixo (`#painel-secao` em `index.html`), atualizado por `js/paginas/home.js` conforme a seção em foco na rolagem. Nome e descrição vêm de `dados/jornada.js`.
- As ilustrações ficam em `js/ui/arte-secao.js` (uma por `id` de seção; uma seção nova precisa da sua).
- Entre seções há só uma frase (`.transicao`), montada como "Agora você vai" + `objetivo`; o objetivo deve começar com um verbo no infinitivo.

## Player das aulas (fases `licao`)
`paginas/fases/licao.html` é um ambiente de tela cheia (`css/fase-player.css`), sem navegação lateral, menu inferior ou barra superior. Vale para as 36 fases com `page: "licao"`; as outras 18 continuam nas bancadas próprias.
- Etapas em `js/dados/licoes.js`. `explica` (`titulo`, `blocos`, e opcionalmente `cfg`, `vertices`, `arestas`) ensina; os demais tipos são questões; `texto` é reflexão sem nota. Fase sem `explica` inicial ganha uma a partir de `contexto` e `conceito`.
- Cada questão tem uma verificação. Erro não revela a resposta. Dica em `jogar` faz a questão não contar como acerto. Exploração livre e `certa: "qualquer"` não valem nota.
- Progresso = etapas percorridas / total. Aproveitamento = acertos / questões.
- A evidência `lic:<fase>` só é enviada com aproveitamento >= 70%. XP e GCoins seguem em `jornada.js` e `economia.js` (só na primeira aprovação).
- Tentativas reprovadas não são gravadas e não contam para a ofensiva.
- Novo formato: função `R.<tipo>(c)` em `js/ui/atividades/licao.js` que desenha em `#area` e chama `pergunta(verificar)`.

## Perfil

`js/paginas/perfil.js` + `css/perfil.css`: só leitura de jornada, atividade e carteira. O progresso parcial das conquistas é calculado apenas para exibição; se uma conquista mudar em `dados/jornada.js`, ajustar `progresso()`. `Graphos.cavaloSvg` (ui/arte-secao.js) é compartilhado com a trilha. Sem contas: não há nome, foto, descrição nem dados sociais.

## Missões e desafio diário

- `js/dados/missoes.js`: programação (diárias, semanais, 30 desafios). Determinística pela data; não reordene nem edite o que já foi publicado, ou o passado muda. Valores: `RECOMPENSAS.missoes` em `dados/economia.js` (3 / 30 / 10).
- `js/nucleo/missoes.js`: regras puras, progresso (`graphos.missoes`) e relógio. Toda página com a jornada o carrega. Pagamento só via `Graphos.economia.premiar`, com chaves `missao:d:<data>:<id>`, `missao:s:<segunda>` e `desafio:<data>`.
- Data: cabeçalho `Date` (+ `Age`) de um `HEAD` sem cache no próprio site, fuso UTC−3; semana começa na segunda. Sem resposta, nada é registrado nem pago.
- "Atividade": fase concluída ou revisada, contada uma vez por dia.
- Migração para backend: substituir `io`, `relogio` e `premiar` em `create()`, e passar a validar a resposta no servidor.
- Limitações: respostas visíveis no código e saldo forjável; progresso não sincroniza entre dispositivos nem entra na exportação; atividade feita offline não conta; o desafio não altera a ofensiva; cache antigo pode mostrar programação desatualizada.
