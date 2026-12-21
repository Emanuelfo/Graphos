/* Graphos / jornada: motor único da Trilha de Aprendizagem gamificada.
   Concentra dados (mundos, fases, conquistas), regras (XP, desbloqueio, conclusão) e persistência.
   Nenhum outro arquivo decide XP, conclusão ou bloqueio: as páginas apenas informam EVIDÊNCIAS
   (eventos reais de aprendizagem) por G.jornada.evidence(id) e leem o resultado.

   REGRAS (documentadas aqui, aplicadas em create()):
   1. Uma fase só aceita evidências enquanto está DESBLOQUEADA e NÃO concluída. Evidências de fases
      bloqueadas são descartadas: nada "adianta" progresso.
   2. Uma fase é concluída quando TODAS as evidências de `needs` foram registradas (evidências são
      eventos verificados pela atividade: resposta conferida, caminho mínimo, análise calculada...).
   3. XP: cada fase concede `xp` UMA vez (primeira conclusão). Cada mundo concluído concede
      WORLD_BONUS UMA vez. Revisões (evidência numa fase já concluída) só incrementam o contador
      de revisões: nunca concedem XP. XP é sempre recalculado a partir das fases concluídas,
      nunca confiado ao valor salvo. XP registra o percurso; não mede capacidade matemática.
   4. Fase desbloqueada = todas as fases de `requires` concluídas.
   5. Conquistas são avaliadas automaticamente após cada mudança e não concedem XP.
   6. Modo livre (?livre=1 nas ferramentas): nenhuma evidência é registrada.
   Persistência: localStorage, chave graphos.jornada (neste navegador e neste dispositivo). */
(function (root) {
  const KEY = "graphos.jornada",
    LEGACY_KEY = "graphos.trilha",
    VERSION = 3,
    WORLD_BONUS = 50;

  /* ---------- Mundos ---------- */
  const WORLDS = [
    { id: "fundamentos", n: 1, nome: "Fundamentos dos grafos", curto: "Fundamentos",
      objetivo: "Compreender, de forma intuitiva, o que é um grafo: vértices, arestas, grau e conexões.",
      resumo: "Vértices, arestas, grau e componentes em situações simples." },
    { id: "tabuleiro", n: 2, nome: "Conhecendo o tabuleiro e o cavalo", curto: "Tabuleiro",
      objetivo: "Compreender as regras do tabuleiro e do cavalo por meio da experimentação.",
      resumo: "Casas, coordenadas, o salto em L e o efeito das bordas." },
    { id: "xadrez", n: 3, nome: "Transformando o xadrez em grafos", curto: "Xadrez em grafos",
      objetivo: "Relacionar os conceitos de grafos ao movimento do cavalo: casas são vértices e saltos são arestas.",
      resumo: "O grafo do cavalo, vizinhança e a relação entre tabuleiro e grafo." },
    { id: "caminhos", n: 4, nome: "Caminhos e distâncias", curto: "Caminhos",
      objetivo: "Investigar trajetórias: caminhos, menor caminho, distância e destinos inalcançáveis.",
      resumo: "Caminhos, distâncias, busca em largura e aplicações em redes reais." },
    { id: "guarini", n: 5, nome: "O desafio original dos Cavalos de Guarini", curto: "Guarini",
      objetivo: "Conhecer o problema central e desenvolver estratégias para resolvê-lo, planejá-lo e analisá-lo.",
      resumo: "O Guarini 3×3: regras, solução, planejamento, validação e análise." },
    { id: "regulares", n: 6, nome: "Derivações regulares de Guarini", curto: "Regulares",
      objetivo: "Investigar como alterações sistemáticas na configuração produzem novos problemas matemáticos.",
      resumo: "Menos ou mais peças, novas posições e metas, tabuleiros maiores e simetria." },
    { id: "irregulares", n: 7, nome: "Derivações irregulares de Guarini", curto: "Irregulares",
      objetivo: "Investigar como irregularidades (casas removidas, caminhos bloqueados, restrições) afetam as soluções.",
      resumo: "Tabuleiros incompletos, arestas cortadas, restrições e grafos irregulares." },
    { id: "avancados", n: 8, nome: "Investigação e desafios avançados", curto: "Avançados",
      objetivo: "Reunir os conhecimentos em problemas que exigem comparação, busca sistemática e justificativa.",
      resumo: "Hipóteses, contagem de estados, busca, mínimos, impossibilidades e laboratório." },
  ];

  /* ---------- Fases ----------
     needs   : evidências exigidas (todas). Formatos: "explorar:i" (conceito i concluído em
               explorar.html), "meta:id" (meta da trilha), "caminhos:min2" (caminho mínimo num
               trajeto de distância ≥ 2).
     requires: fases que precisam estar concluídas para desbloquear. A trilha é UMA cadeia: cada fase exige
               exatamente a anterior na ordem de PHASES (a ordem do array é a ordem da trilha). Uma mesma
               página pode abrigar fases de seções diferentes (ex.: Explorar). Os testes garantem a cadeia.
     legacyRequires / oldId: só para as 18 fases que já existiam (versão 2 do progresso). oldId é o
               identificador antigo; legacyRequires é uma lista de alternativas (conjuntos de ids novos): as fases que eram a anterior em cada cadeia antiga. Servem
               apenas para NÃO descartar o progresso de quem já concluiu fases antes da expansão da trilha (50+
               fases em 8 seções); nunca desbloqueiam nada e só valem para progresso migrado (campo mig).
     lab/pesquisa: conexões contextuais com as outras áreas. */
  const P = (o) => ({ ...o, href: `${o.page}.html?fase=${o.id}` });
  const PHASES = [
    P({
      id: "1.1", world: "fundamentos", page: "licao", nome: "Conhecendo os grafos", xp: 20, requires: [],
      needs: ["lic:1.1"],
      objetivo: "Compreender intuitivamente o que é um grafo.",
      contexto: "Um grafo é uma forma de desenhar elementos e as relações entre eles.",
      conceito: "Grafo: pontos (vértices) e ligações (arestas).",
      atividade: "Responda duas perguntas sobre um grafo de amizades.",
      criterio: "Responder corretamente as duas etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "1.2", world: "fundamentos", page: "licao", nome: "Vértices e arestas", xp: 25, requires: ["1.1"],
      needs: ["lic:1.2"],
      objetivo: "Identificar e contar vértices, arestas e o grau de um vértice.",
      contexto: "Para descrever um grafo é preciso contar seus pontos e ligações.",
      conceito: "Grau é o número de arestas que saem de um vértice.",
      atividade: "Conte vértices e arestas e encontre o vértice de maior grau.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "1.3", world: "fundamentos", page: "licao", nome: "Conectando pontos", xp: 30, requires: ["1.2"],
      needs: ["lic:1.3"],
      objetivo: "Construir grafos a partir de relações simples.",
      contexto: "Uma lista de relações pode virar um desenho com pontos e ligações.",
      conceito: "Cada relação entre dois elementos vira uma aresta.",
      atividade: "Ligue os vértices conforme as relações descritas.",
      criterio: "Construir corretamente os dois grafos.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "1.4", world: "fundamentos", page: "licao", nome: "Interpretando grafos", xp: 30, requires: ["1.3"],
      needs: ["lic:1.4"],
      objetivo: "Interpretar informações representadas por grafos: grau, componentes e conexão.",
      contexto: "Um grafo pode ter partes separadas.",
      conceito: "Componente conexa: pedaço do grafo em que se vai de qualquer vértice a qualquer outro.",
      atividade: "Leia o grafo e responda sobre grau, componentes e conexão.",
      criterio: "Responder corretamente as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "1.5", world: "fundamentos", page: "licao", nome: "Grafos na prática", xp: 35, requires: ["1.4"],
      needs: ["lic:1.5"],
      objetivo: "Representar situações cotidianas como redes de conexões.",
      contexto: "Mapas, redes sociais e metrôs são grafos.",
      conceito: "Modelar é decidir o que são vértices e o que são arestas.",
      atividade: "Modele ruas, metrô e redes sociais como grafos.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "2.1", world: "tabuleiro", page: "licao", nome: "Explorando o tabuleiro", xp: 30, requires: ["1.5"],
      needs: ["lic:2.1"],
      objetivo: "Reconhecer casas, linhas, colunas e coordenadas.",
      contexto: "Cada casa do tabuleiro tem um nome: letra da linha e número da coluna.",
      conceito: "Coordenada: letra (linha) + número (coluna).",
      atividade: "Localize casas e conte casas do tabuleiro.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "2.2", world: "tabuleiro", page: "licao", nome: "Movimentos do cavalo", xp: 35, requires: ["2.1"],
      needs: ["lic:2.2"],
      objetivo: "Compreender o movimento em L.",
      contexto: "O cavalo salta em L e pode passar por cima de outras peças.",
      conceito: "Salto em L: duas casas numa direção e uma na perpendicular.",
      atividade: "Descubra para onde o cavalo pode saltar.",
      criterio: "Concluir as duas etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "2.3", world: "tabuleiro", page: "licao", nome: "Para onde posso ir?", xp: 35, requires: ["2.2"],
      needs: ["lic:2.3"],
      objetivo: "Identificar os movimentos legais a partir de uma casa.",
      contexto: "Dado o cavalo numa casa, é preciso listar todos os destinos.",
      conceito: "Movimento legal: um salto em L que termina dentro do tabuleiro numa casa livre.",
      atividade: "Marque todos os destinos possíveis a partir de duas casas.",
      criterio: "Marcar corretamente os dois conjuntos de destinos.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "2.4", world: "tabuleiro", page: "licao", nome: "Os limites do tabuleiro", xp: 40, requires: ["2.3"],
      needs: ["lic:2.4"],
      objetivo: "Compreender como as bordas restringem os movimentos.",
      contexto: "Perto das bordas alguns saltos saem do tabuleiro.",
      conceito: "As bordas reduzem o número de movimentos possíveis.",
      atividade: "Compare os movimentos em um canto e no centro.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "2.5", world: "tabuleiro", page: "licao", nome: "Comparando posições", xp: 40, requires: ["2.4"],
      needs: ["lic:2.5"],
      objetivo: "Investigar como a posição inicial afeta as possibilidades de movimento.",
      contexto: "Nem todas as casas oferecem a mesma liberdade ao cavalo.",
      conceito: "O número de movimentos depende da posição: canto, borda ou centro.",
      atividade: "Conte casas por número de movimentos e compare posições.",
      criterio: "Concluir as duas etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "3.1", world: "xadrez", page: "explorar", nome: "Casas como vértices", xp: 40, requires: ["2.5"],
      legacyRequires: [[]], oldId: "1.1",
      needs: ["explorar:0"],
      objetivo: "Reconhecer as casas como vértices e perceber que o grau (número de arestas) varia de vértice para vértice.",
      contexto: "Um tabuleiro de xadrez parece um conjunto de quadrados. Para um cavalo, porém, cada casa é um ponto de partida com um número diferente de destinos.",
      conceito: "Vértice é um ponto do grafo. Grau é o número de arestas que saem dele.",
      atividade: "Toque num canto e numa casa do centro do tabuleiro e compare quantos saltos saem de cada uma.",
      criterio: "Observar vértices de pelo menos dois graus diferentes.",
      lab: {"href":"grafo.html","label":"Ver o grafo do cavalo no Laboratório"},
    }),
    P({
      id: "3.2", world: "xadrez", page: "explorar", nome: "Movimentos como arestas", xp: 40, requires: ["3.1"],
      legacyRequires: [["3.1"]], oldId: "1.2",
      needs: ["explorar:1"],
      objetivo: "Identificar arestas como ligações entre duas casas e contá-las num vértice.",
      contexto: "Cada salto em L que termina dentro do tabuleiro liga duas casas. Essa ligação é a aresta.",
      conceito: "Aresta é uma ligação entre dois vértices. Num canto sobram poucos saltos que cabem no tabuleiro.",
      atividade: "Explore as arestas de B3 e responda: quantas arestas saem do canto A1?",
      criterio: "Responder corretamente o número de arestas do canto A1.",
      lab: {"href":"grafo.html","label":"Ver as arestas no Laboratório"},
    }),
    P({
      id: "3.3", world: "xadrez", page: "licao", nome: "Construindo o grafo do cavalo", xp: 45, requires: ["3.2"],
      needs: ["lic:3.3"],
      objetivo: "Construir o grafo do cavalo ligando casas por saltos.",
      contexto: "Para obter o grafo basta ligar as casas que um salto liga.",
      conceito: "Grafo do cavalo: vértices são casas; arestas são saltos possíveis.",
      atividade: "Construa o grafo do cavalo no 3×3 e conte arestas no 3×4.",
      criterio: "Construir o grafo corretamente e contar as arestas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "3.4", world: "xadrez", page: "explorar", nome: "Explorando as conexões", xp: 40, requires: ["3.3"],
      legacyRequires: [["3.2"]], oldId: "1.3",
      needs: ["explorar:2"],
      objetivo: "Decidir se duas casas são adjacentes a partir do deslocamento em L.",
      contexto: "Duas casas estão ligadas quando um único salto do cavalo leva de uma à outra.",
      conceito: "Dois vértices são adjacentes quando há uma aresta entre eles.",
      atividade: "Teste pares de casas até encontrar ao menos um par adjacente e um par que não é.",
      criterio: "Testar um par adjacente e um par não adjacente.",
      lab: {"href":"grafo.html","label":"Consultar adjacências no Laboratório"},
    }),
    P({
      id: "3.5", world: "xadrez", page: "licao", nome: "Tabuleiro e grafo", xp: 45, requires: ["3.4"],
      needs: ["lic:3.5"],
      objetivo: "Relacionar o tabuleiro e o grafo como duas representações do mesmo problema.",
      contexto: "O mesmo problema pode ser visto no tabuleiro ou no grafo.",
      conceito: "Casas isoladas e componentes aparecem claramente no grafo.",
      atividade: "Interprete o grafo do cavalo no 3×3.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "4.1", world: "caminhos", page: "explorar", nome: "Encontrando caminhos", xp: 50, requires: ["3.5"],
      legacyRequires: [["3.4"]], oldId: "1.4",
      needs: ["explorar:3"],
      objetivo: "Construir um caminho: uma sequência de casas em que cada uma é adjacente à seguinte.",
      contexto: "Para ir de uma casa a outra, o cavalo encadeia saltos. Cada salto precisa ser uma aresta.",
      conceito: "Um caminho é uma sequência de vértices consecutivos adjacentes. Seu comprimento é o número de arestas.",
      atividade: "Parta de uma casa e continue pelos saltos do cavalo até formar um caminho de pelo menos 3 arestas.",
      criterio: "Formar um caminho válido com pelo menos 3 arestas.",
      lab: {"href":"analise.html","label":"Investigar caminhos no Laboratório"},
    }),
    P({
      id: "4.2", world: "caminhos", page: "licao", nome: "Existem outros caminhos?", xp: 50, requires: ["4.1"],
      needs: ["lic:4.2"],
      objetivo: "Perceber que existem vários caminhos entre duas casas, de comprimentos diferentes.",
      contexto: "Entre duas casas costuma haver muitos caminhos.",
      conceito: "Caminho qualquer ≠ caminho mínimo.",
      atividade: "Encontre dois caminhos diferentes e a distância mínima.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "4.3", world: "caminhos", page: "caminhos", nome: "Qual é o menor caminho?", xp: 70, requires: ["4.2"],
      legacyRequires: [["4.6"]], oldId: "2.2",
      needs: ["caminhos:min2"],
      objetivo: "Encontrar um caminho de comprimento mínimo movendo o cavalo e comparar com o mínimo calculado.",
      contexto: "Chegar ao destino é uma coisa; chegar com o menor número de saltos é outra.",
      conceito: "Um caminho mínimo tem comprimento igual à distância. Pode haver vários caminhos mínimos.",
      atividade: "Leve o cavalo da origem ao destino em um nível cuja distância seja de pelo menos 2 saltos, usando o menor número possível.",
      criterio: "Chegar ao destino com exatamente o número mínimo de saltos, num trajeto de distância ≥ 2.",
      lab: {"href":"analise.html","label":"Comparar caminhos no Laboratório"},
      pesquisa: {"href":"pesquisa.html#fundamentacao","label":"Caminhos mínimos na fundamentação"},
    }),
    P({
      id: "4.4", world: "caminhos", page: "explorar", nome: "A distância entre casas", xp: 50, requires: ["4.3"],
      legacyRequires: [["4.1"]], oldId: "1.5",
      needs: ["explorar:4"],
      objetivo: "Estimar e conferir a distância entre duas casas, usando as camadas da busca em largura.",
      contexto: "Há muitos caminhos entre duas casas. A pergunta útil é: qual o menor número de saltos?",
      conceito: "Distância é o menor número de arestas de um caminho entre dois vértices. A busca em largura a calcula por camadas.",
      atividade: "Escolha duas casas, aposte a distância e confira. A evidência vale quando você acerta num par cuja distância ainda não tinha sido revelada.",
      criterio: "Acertar a distância de um par antes de vê-la revelada.",
      lab: {"href":"analise.html","label":"Medir distâncias no Laboratório"},
      pesquisa: {"href":"pesquisa.html#fundamentacao","label":"Caminhos mínimos na fundamentação"},
    }),
    P({
      id: "4.5", world: "caminhos", page: "caminhos", nome: "Quando não existe caminho", xp: 60, requires: ["4.4"],
      legacyRequires: [["4.3"]], oldId: "2.3",
      needs: ["meta:sem-caminho"],
      objetivo: "Reconhecer que alguns destinos são inalcançáveis e justificar isso pelas casas alcançáveis.",
      contexto: "Nem todo destino pode ser atingido: em certos tabuleiros o grafo se divide em partes desconectadas.",
      conceito: "Se não existe caminho entre dois vértices, eles estão em componentes conexas diferentes.",
      atividade: "No nível “Existe caminho?” (ou num tabuleiro seu), use Casas alcançáveis e verifique que o destino não aparece.",
      criterio: "Verificar, pelas casas alcançáveis, que um destino não pode ser atingido.",
      lab: {"href":"analise.html","label":"Ver componentes conexas no Laboratório"},
      pesquisa: {"href":"pesquisa.html#fundamentacao","label":"Conectividade na fundamentação"},
    }),
    P({
      id: "4.6", world: "caminhos", page: "pecas", nome: "Investigando caminhos", xp: 60, requires: ["4.5"],
      legacyRequires: [["4.4"], ["4.1"]], oldId: "2.1",
      needs: ["pecas:graus","pecas:caminho"],
      objetivo: "Comparar os grafos gerados pelos movimentos de peças diferentes e perceber que a regra, não o tabuleiro, decide as arestas.",
      contexto: "O mesmo tabuleiro pode virar redes muito diferentes. Depende de qual peça está em jogo: a torre anda em linha reta, o bispo só na diagonal, o rei uma casa por vez.",
      conceito: "Cada peça define uma regra de movimento. A regra decide quais arestas existem e, portanto, o grau de cada casa, as distâncias e quantas componentes conexas o grafo tem. O bispo, por exemplo, nunca muda a cor da casa: o grafo dele fica dividido em duas partes.",
      atividade: "Escolha uma peça, toque numa casa de canto e conte os movimentos dela. Troque de peça e toque na mesma casa. Depois confira um caminho entre duas casas.",
      criterio: "Observar o grau da mesma casa em duas peças e conferir um caminho (ou a ausência dele).",
      lab: {"href":"pecas.html?livre=1","label":"Comparar peças no Laboratório"},
    }),
    P({
      id: "4.7", world: "caminhos", page: "redes", nome: "Na prática: redes de transporte", xp: 70, requires: ["4.6"],
      legacyRequires: [["8.3"]], oldId: "5.1",
      needs: ["redes:transporte"],
      objetivo: "Ler um mapa de metrô como grafo: identificar o que são vértices e arestas e comparar trajetos entre duas estações.",
      contexto: "Um mapa de linhas parece um desenho específico de transporte. Para a matemática, é um grafo com nome de lugar.",
      conceito: "Em uma rede de transporte, cada estação é um vértice e cada trecho direto entre duas estações é uma aresta. O trajeto com menos estações é um caminho mínimo.",
      atividade: "Compare dois trajetos entre as estações destacadas, responda quantas arestas tem o menor e confira com a busca em largura.",
      criterio: "Indicar corretamente o número de arestas do trajeto mais curto.",
      lab: {"href":"analise.html?livre=1","label":"Medir caminhos no Laboratório"},
    }),
    P({
      id: "4.8", world: "caminhos", page: "redes", nome: "Na prática: redes de computadores", xp: 70, requires: ["4.7"],
      legacyRequires: [["4.7"]], oldId: "5.2",
      needs: ["redes:computadores"],
      objetivo: "Descobrir quais pontos de uma rede, se caírem, deixam outros dispositivos sem comunicação.",
      contexto: "Numa rede de computadores, alguns roteadores concentram a comunicação. Tirar um deles pode isolar um grupo inteiro.",
      conceito: "Um vértice cuja remoção aumenta o número de componentes conexas é um ponto de articulação. Ele é uma vulnerabilidade da rede.",
      atividade: "Clique nos roteadores para simular falhas e encontre um ponto de articulação: um único que, removido, separa a rede.",
      criterio: "Identificar um vértice cuja remoção desconecta a rede e explicar por quê.",
      lab: {"href":"estrutura.html?livre=1","label":"Remover casas no Laboratório"},
    }),
    P({
      id: "4.9", world: "caminhos", page: "redes", nome: "Na prática: redes sociais", xp: 80, requires: ["4.8"],
      legacyRequires: [["4.8"]], oldId: "5.3",
      needs: ["redes:sociais"],
      objetivo: "Comparar qualidades de caminho quando as arestas não são todas iguais.",
      contexto: "Entre duas pessoas pode haver vários caminhos de amizade. O mais curto nem sempre é o mais confiável.",
      conceito: "Quando cada aresta tem um peso, é preciso escolher o critério: o caminho mais curto minimiza a soma dos pesos; o mais forte maximiza a menor ligação do trajeto.",
      atividade: "Ligue duas pessoas por um caminho e compare com o trajeto de menor soma e com o de ligação mais forte. Explique qual escolheria.",
      criterio: "Construir um caminho válido entre as duas pessoas e compará-lo com os dois critérios.",
      lab: {"href":"analise.html?livre=1","label":"Investigar caminhos no Laboratório"},
      pesquisa: {"href":"pesquisa.html#fundamentacao","label":"Caminhos mínimos na fundamentação"},
    }),
    P({
      id: "5.1", world: "guarini", page: "licao", nome: "Conhecendo o problema de Guarini", xp: 60, requires: ["4.9"],
      needs: ["lic:5.1"],
      objetivo: "Compreender as regras e a meta do problema original de Guarini (3×3).",
      contexto: "Dois cavalos brancos e dois pretos, em lados opostos de um tabuleiro 3×3, precisam trocar de lugar.",
      conceito: "Regras: um cavalo por casa, sem capturas, cada movimento é um salto em L para casa vazia.",
      atividade: "Marque a meta e identifique movimentos e regras.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "5.2", world: "guarini", page: "licao", nome: "Explorando os movimentos possíveis", xp: 65, requires: ["5.1"],
      needs: ["lic:5.2"],
      objetivo: "Explorar livremente os movimentos e contar os movimentos legais.",
      contexto: "Antes de buscar uma solução, observe o que é possível.",
      conceito: "Movimento legal: salto em L para casa vazia.",
      atividade: "Mova os cavalos e responda sobre os movimentos legais.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "5.3", world: "guarini", page: "licao", nome: "Encontrando uma solução", xp: 70, requires: ["5.2"],
      needs: ["lic:5.3"],
      objetivo: "Resolver a troca de cavalos no 3×3.",
      contexto: "Agora é hora de trocar de lado.",
      conceito: "Solução: sequência de movimentos legais que leva as brancas às casas das pretas e vice-versa.",
      atividade: "Resolva o problema (com dicas, se precisar).",
      criterio: "Concluir a troca.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "5.4", world: "guarini", page: "licao", nome: "Planejando os movimentos", xp: 75, requires: ["5.3"],
      needs: ["lic:5.4"],
      objetivo: "Planejar a solução em etapas e perceber que uma jogada afeta as seguintes.",
      contexto: "Problemas longos pedem planejamento.",
      conceito: "Decompor em etapas torna o planejamento possível.",
      atividade: "Alcance as posições marcadas, uma a uma.",
      criterio: "Concluir as duas etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "5.5", world: "guarini", page: "licao", nome: "A solução é válida?", xp: 80, requires: ["5.4"],
      needs: ["lic:5.5"],
      objetivo: "Verificar se uma sequência de movimentos é válida e resolve o problema.",
      contexto: "Nem toda sequência que parece boa é solução.",
      conceito: "Validar: cada movimento é legal e a posição final é a meta.",
      atividade: "Avalie três sequências.",
      criterio: "Avaliar corretamente as sequências.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "5.6", world: "guarini", page: "licao", nome: "Existem outras soluções?", xp: 80, requires: ["5.5"],
      needs: ["lic:5.6"],
      objetivo: "Perceber que há muitas soluções e contá-las.",
      contexto: "Uma solução não é a única.",
      conceito: "Soluções diferentes podem ter o mesmo comprimento mínimo.",
      atividade: "Resolva começando de outro modo e estime quantas soluções mínimas existem.",
      criterio: "Concluir as duas etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "5.7", world: "guarini", page: "licao", nome: "Analisando a solução", xp: 85, requires: ["5.6"],
      needs: ["lic:5.7"],
      objetivo: "Analisar uma solução: contagens, limite inferior e justificativa.",
      contexto: "Resolver é diferente de entender a solução.",
      conceito: "Limite inferior: soma das distâncias individuais; o mínimo real pode ser maior.",
      atividade: "Analise a solução mínima e explique.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "6.1", world: "regulares", page: "licao", nome: "Guarini com menos peças", xp: 80, requires: ["5.7"],
      needs: ["lic:6.1"],
      objetivo: "Investigar o efeito de usar menos cavalos.",
      contexto: "Menos peças, mesmo tabuleiro.",
      conceito: "O mínimo depende do número de peças.",
      atividade: "Preveja e resolva a troca de 1 contra 1.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "6.2", world: "regulares", page: "licao", nome: "Novas posições iniciais", xp: 85, requires: ["6.1"],
      needs: ["lic:6.2"],
      objetivo: "Comparar posições iniciais diferentes.",
      contexto: "Mesmo tabuleiro e regras, outra posição inicial.",
      conceito: "O mínimo depende da posição inicial.",
      atividade: "Compare três posições e conclua.",
      criterio: "Concluir as quatro etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "6.3", world: "regulares", page: "licao", nome: "Novas posições de destino", xp: 85, requires: ["6.2"],
      needs: ["lic:6.3"],
      objetivo: "Investigar metas que não são a troca completa.",
      contexto: "A meta também pode mudar.",
      conceito: "O mínimo depende da meta; algumas metas são inalcançáveis.",
      atividade: "Resolva metas diferentes e avalie se são possíveis.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "6.4", world: "regulares", page: "troca", nome: "Tabuleiro maior", xp: 80, requires: ["6.3"],
      legacyRequires: [["4.5"], ["4.3"]], oldId: "3.1",
      needs: ["meta:troca"],
      objetivo: "Resolver o problema de troca: brancos nas casas iniciais dos pretos e vice-versa, sem capturas.",
      contexto: "É o problema original da pesquisa: dois cavalos brancos e dois pretos num tabuleiro 4 × 3 precisam trocar de lugar.",
      conceito: "Cada posição do conjunto de cavalos é um estado; cada movimento legal liga dois estados.",
      atividade: "Mova os cavalos até que cada cor ocupe as casas iniciais da outra.",
      criterio: "Concluir a troca respeitando as regras (qualquer número de movimentos).",
      lab: {"href":"solucao.html","label":"Ver a solução animada no Laboratório"},
      pesquisa: {"href":"pesquisa.html#problema","label":"O problema na Pesquisa"},
    }),
    P({
      id: "6.5", world: "regulares", page: "licao", nome: "Mais cavalos", xp: 90, requires: ["6.4"],
      needs: ["lic:6.5"],
      objetivo: "Investigar o efeito de aumentar o número de cavalos e contar posições possíveis.",
      contexto: "Mais peças: muito mais posições.",
      conceito: "O número de posições é C(n,k)·C(n−k,k).",
      atividade: "Conte posições, resolva e compare.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "6.6", world: "regulares", page: "licao", nome: "Configurações simétricas", xp: 90, requires: ["6.5"],
      needs: ["lic:6.6"],
      objetivo: "Investigar simetria: o espelho de uma solução.",
      contexto: "Simetria pode reduzir o trabalho.",
      conceito: "Se instância é simétrica, o espelho de uma solução é solução.",
      atividade: "Espelhe movimentos e teste a propriedade.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "6.7", world: "regulares", page: "troca", nome: "Comparando soluções", xp: 100, requires: ["6.6"],
      legacyRequires: [["6.4"]], oldId: "3.2",
      needs: ["meta:troca-minimo"],
      objetivo: "Distinguir resolver de resolver da melhor forma: igualar o número mínimo de movimentos.",
      contexto: "Resolver a troca não prova que não existia solução menor. O mínimo exato vem da busca no espaço de posições.",
      conceito: "O mínimo é calculado por busca em largura sobre as posições; comparar com ele mostra o que foi desvio.",
      atividade: "Refaça a troca comparando estratégias, até igualar o mínimo calculado.",
      criterio: "Concluir a troca com exatamente o mínimo de movimentos calculado.",
      lab: {"href":"solucao.html","label":"Ver a sequência mínima no Laboratório"},
      pesquisa: {"href":"pesquisa.html#metodologia","label":"Metodologia da busca"},
    }),
    P({
      id: "6.8", world: "regulares", page: "licao", nome: "Criando uma variação regular", xp: 100, requires: ["6.7"],
      needs: ["lic:6.8"],
      objetivo: "Criar e analisar uma variação regular do problema.",
      contexto: "Agora é sua vez de criar um problema.",
      conceito: "Uma variação deve investigar uma questão específica.",
      atividade: "Monte a variação, calcule e conclua.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "7.1", world: "irregulares", page: "licao", nome: "Um tabuleiro incompleto", xp: 95, requires: ["6.8"],
      needs: ["lic:7.1"],
      objetivo: "Investigar o efeito de remover casas do tabuleiro.",
      contexto: "Nem todo tabuleiro é um retângulo completo.",
      conceito: "Remover uma casa remove um vértice e suas arestas.",
      atividade: "Preveja, resolva e explique.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "7.2", world: "irregulares", page: "licao", nome: "Caminhos bloqueados", xp: 100, requires: ["7.1"],
      needs: ["lic:7.2"],
      objetivo: "Investigar o efeito de bloquear conexões (arestas).",
      contexto: "Em vez de remover casas, bloqueamos saltos.",
      conceito: "Cortar arestas altera caminhos e pode prender peças.",
      atividade: "Preveja cortes, impossibilite a troca e conte o mínimo de cortes.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "7.3", world: "irregulares", page: "licao", nome: "Casas inacessíveis", xp: 100, requires: ["7.2"],
      needs: ["lic:7.3"],
      objetivo: "Distinguir casas inacessíveis de problemas impossíveis.",
      contexto: "Um grafo desconexo não é automaticamente insolúvel.",
      conceito: "Depende de onde estão as peças e as metas.",
      atividade: "Compare instâncias com casas inacessíveis.",
      criterio: "Concluir as quatro etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "7.4", world: "irregulares", page: "licao", nome: "Tabuleiro assimétrico", xp: 105, requires: ["7.3"],
      needs: ["lic:7.4"],
      objetivo: "Investigar como a falta de simetria muda os resultados.",
      contexto: "O espelho nem sempre vale.",
      conceito: "Simetria exige que tabuleiro, peças e meta sejam simétricos.",
      atividade: "Compare uma posição e seu espelho.",
      criterio: "Concluir as três etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "7.5", world: "irregulares", page: "licao", nome: "Novas restrições", xp: 105, requires: ["7.4"],
      needs: ["lic:7.5"],
      objetivo: "Investigar restrições de movimento por cor.",
      contexto: "Algumas casas podem ser proibidas a uma cor.",
      conceito: "Restrições podem aumentar o mínimo ou impossibilitar.",
      atividade: "Preveja o efeito de restrições e resolva uma.",
      criterio: "Concluir as quatro etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "7.6", world: "irregulares", page: "licao", nome: "Guarini em um grafo irregular", xp: 110, requires: ["7.5"],
      needs: ["lic:7.6"],
      objetivo: "Aplicar o problema a grafos que não são tabuleiros.",
      contexto: "O problema é sobre grafos, não só sobre tabuleiros.",
      conceito: "A troca exige ramificação ou ciclo.",
      atividade: "Avalie grafos diferentes e resolva um.",
      criterio: "Concluir as seis etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "7.7", world: "irregulares", page: "troca", nome: "Quando existe solução?", xp: 90, requires: ["7.6"],
      legacyRequires: [["8.5"]], oldId: "3.4",
      needs: ["meta:irregular"],
      objetivo: "Investigar como retirar casas altera caminhos, o mínimo e a possibilidade da troca.",
      contexto: "A pesquisa estende o problema a tabuleiros com casas removidas.",
      conceito: "Casas ausentes não bloqueiam o salto, apenas deixam de ser destinos. O grafo muda; os cálculos precisam ser refeitos.",
      atividade: "Na etapa Tabuleiros irregulares, escolha ou edite um tabuleiro com casas removidas e calcule a análise.",
      criterio: "Calcular a análise de um tabuleiro com casas removidas.",
      lab: {"href":"estrutura.html?modo=tabuleiro","label":"Criar um tabuleiro irregular no Laboratório"},
      pesquisa: {"href":"pesquisa.html#desenvolvimento","label":"Tabuleiros irregulares na Pesquisa"},
    }),
    P({
      id: "7.8", world: "irregulares", page: "licao", nome: "Criando um desafio irregular", xp: 120, requires: ["7.7"],
      needs: ["lic:7.8"],
      objetivo: "Criar um desafio irregular e prever se tem solução.",
      contexto: "Agora você cria o desafio.",
      conceito: "Previsão e justificativa matemática.",
      atividade: "Monte, preveja, calcule e justifique.",
      criterio: "Concluir as duas etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "8.1", world: "avancados", page: "laboratorio", nome: "Comparando instâncias", xp: 80, requires: ["7.8"],
      legacyRequires: [["7.7"]], oldId: "4.1",
      needs: ["meta:hipotese"],
      objetivo: "Prever o efeito de alterar o tabuleiro e testar a previsão com o cálculo real.",
      contexto: "Antes de calcular, um matemático conjectura. Depois confronta a conjectura com os fatos.",
      conceito: "Hipótese é uma previsão que pode ser refutada; o cálculo do grafo decide.",
      atividade: "Altere o tabuleiro, registre sua previsão e teste.",
      criterio: "Registrar uma previsão e testá-la com o cálculo.",
      lab: {"href":"estrutura.html?modo=tabuleiro","label":"Alterar tabuleiros no Laboratório"},
      pesquisa: {"href":"pesquisa.html#metodologia","label":"Como a investigação testa conjecturas"},
    }),
    P({
      id: "8.2", world: "avancados", page: "laboratorio", nome: "Preveja antes de testar", xp: 90, requires: ["8.1"],
      legacyRequires: [["8.1"]], oldId: "4.2",
      needs: ["meta:acerto"],
      objetivo: "Desenvolver intuição sobre propriedades dos tabuleiros acertando previsões antes do teste.",
      contexto: "Quando previsões acertam por razões, e não por sorte, a estrutura do problema está sendo compreendida.",
      conceito: "Padrões observados orientam novas hipóteses; uma previsão certa não substitui uma demonstração.",
      atividade: "Teste novas hipóteses até acertar uma previsão antes de ver o resultado.",
      criterio: "Acertar uma previsão registrada antes do teste.",
      lab: {"href":"estrutura.html?modo=tabuleiro","label":"Testar outros tabuleiros no Laboratório"},
    }),
    P({
      id: "8.3", world: "avancados", page: "combinatoria", nome: "Explorando estados", xp: 100, requires: ["8.2"],
      legacyRequires: [["8.2"], ["8.1"]], oldId: "4.3",
      needs: ["meta:contagem"],
      objetivo: "Contar as disposições iniciais do Xadrez de Fischer por dedução e conferir por enumeração.",
      contexto: "No Xadrez 960 a primeira fileira é sorteada, com restrições. Quantas disposições existem?",
      conceito: "Princípio multiplicativo e correção de contagens por casos; enumeração como verificação.",
      atividade: "Monte a contagem passo a passo e confira com a enumeração das 960 disposições.",
      criterio: "Conferir que a contagem coincide com a enumeração.",
      lab: {"href":"combinatoria.html?livre=1","label":"Explorar as 960 disposições (modo livre)"},
    }),
    P({
      id: "8.4", world: "avancados", page: "licao", nome: "Buscando soluções", xp: 120, requires: ["8.3"],
      needs: ["lic:8.4"],
      objetivo: "Compreender a busca em largura no espaço de estados.",
      contexto: "Computadores resolvem testando estados por camadas.",
      conceito: "Busca em largura: camada a camada, garante o mínimo.",
      atividade: "Interprete o gráfico das camadas.",
      criterio: "Concluir as quatro etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "8.5", world: "avancados", page: "troca", nome: "Solução mínima", xp: 90, requires: ["8.4"],
      legacyRequires: [["6.7"]], oldId: "3.3",
      needs: ["meta:analise"],
      objetivo: "Comparar o limite inferior (soma das distâncias individuais) com o mínimo exato e entender a paridade.",
      contexto: "Cada cavalo, sozinho, tem um caminho mais curto até seu destino. A soma desses caminhos limita o total por baixo, mas os cavalos se atrapalham.",
      conceito: "Limite inferior: nenhum plano usa menos movimentos que ele. Paridade: cada salto troca a cor da casa do cavalo.",
      atividade: "Na etapa Matemática, calcule o mínimo e compare o limite inferior com o resultado exato.",
      criterio: "Calcular a análise (limite inferior, paridade e mínimo exato) de uma troca possível.",
      lab: {"href":"analise.html","label":"Analisar o grafo no Laboratório"},
      pesquisa: {"href":"pesquisa.html#argumentos","label":"Argumentos de limite e paridade"},
    }),
    P({
      id: "8.6", world: "avancados", page: "licao", nome: "Investigando casos impossíveis", xp: 130, requires: ["8.5"],
      needs: ["lic:8.6"],
      objetivo: "Provar que uma meta é impossível usando um invariante.",
      contexto: "Não basta tentar: é preciso provar.",
      conceito: "Invariante: propriedade que nenhum movimento altera.",
      atividade: "Investigue uma meta impossível e justifique.",
      criterio: "Concluir as cinco etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
    P({
      id: "8.7", world: "avancados", page: "licao", nome: "Laboratório de Guarini", xp: 150, requires: ["8.6"],
      needs: ["lic:8.7"],
      objetivo: "Comparar duas instâncias e justificar com argumentos matemáticos.",
      contexto: "Capstone: você é o pesquisador.",
      conceito: "Comparação fundamentada em cálculo exato.",
      atividade: "Monte A e B, compare e escreva um relatório.",
      criterio: "Concluir as quatro etapas.",
      lab: { href: "lab.html", label: "Ferramentas do Laboratório" },
    }),
  ];

  /* Páginas de atividades e as fases que cada uma abriga. */
  const PAGES = {};
  PHASES.forEach((p) => (PAGES[p.page] = [...(PAGES[p.page] || []), p.id]));

  const BY_ID = Object.fromEntries(PHASES.map((p) => [p.id, p]));
  const WORLD_BY_ID = Object.fromEntries(WORLDS.map((w) => [w.id, w]));
  WORLDS.forEach((w) => (w.fases = PHASES.filter((p) => p.world === w.id).map((p) => p.id)));
  PHASES.forEach((p) => (p.proximas = PHASES.filter((q) => q.requires.includes(p.id)).map((q) => q.id)));
  const XP_MAX = PHASES.reduce((s, p) => s + p.xp, 0) + WORLD_BONUS * WORLDS.length;

  /* ---------- Conquistas (sem XP) ---------- */
  const OLD_ACH = { fundamentos: "vila", caminhos: "labirinto", guarini: "reino", avancados: "possibilidades" };
  const worldAch = (w, nome, desc) => ({
    id: `mundo-${OLD_ACH[w] || w}`,
    nome,
    desc: desc || `Conclua todas as fases da Seção ${WORLD_BY_ID[w].n}: ${WORLD_BY_ID[w].nome}.`,
    test: (a) => a.worldDone(w),
  });
  const ACHIEVEMENTS = [
    { id: "primeiro-passo", nome: "Primeiro passo", desc: "Conclua sua primeira fase.", test: (a) => a.doneCount() >= 1 },
    worldAch("fundamentos", "Fundamentos dominados", "Conclua a Seção 1: Fundamentos dos grafos."),
    worldAch("tabuleiro", "Dono do tabuleiro"),
    worldAch("xadrez", "Do xadrez ao grafo"),
    worldAch("caminhos", "Saiu do labirinto", "Conclua a Seção 4: Caminhos e distâncias."),
    worldAch("guarini", "Cavaleiro do Reino", "Conclua a Seção 5: o desafio original dos Cavalos de Guarini."),
    worldAch("regulares", "Mestre das derivações"),
    worldAch("irregulares", "Arquiteto do irregular"),
    worldAch("avancados", "Cientista de possibilidades", "Conclua a Seção 8: Investigação e desafios avançados."),
    { id: "sem-saida", nome: "Reconhecer o impossível", desc: "Mostre que um destino é inalcançável (fase 4.5).", test: (a) => a.isDone("4.5") },
    { id: "minimo-comprovado", nome: "Mínimo comprovado", desc: "Resolva a troca de cavalos com o número mínimo de movimentos (fase 6.7).", test: (a) => a.isDone("6.7") },
    { id: "previsao-certeira", nome: "Previsão certeira", desc: "Acerte uma previsão antes de testá-la (fase 8.2).", test: (a) => a.isDone("8.2") },
    { id: "guarini-resolvido", nome: "Guarini resolvido", desc: "Resolva o problema original dos Cavalos de Guarini (fase 5.3).", test: (a) => a.isDone("5.3") },
    { id: "prova-de-impossivel", nome: "Prova de impossibilidade", desc: "Explique por que uma meta é impossível (fase 8.6).", test: (a) => a.isDone("8.6") },
    { id: "quatro-mundos", nome: "Quatro mundos visitados", desc: "Conclua ao menos uma fase em cada uma das quatro primeiras seções.", test: (a) => WORLDS.slice(0, 4).every((w) => w.fases.some((f) => a.isDone(f))) },
    { id: "jornada-completa", nome: "Jornada completa", desc: "Conclua todas as fases disponíveis.", test: (a) => a.doneCount() === PHASES.length },
  ];

  /* ---------- Estado: validação ---------- */
  const blank = () => ({ v: VERSION, prog: {}, done: {}, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false });
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
  /* Fase concluída é válida se o pré-requisito atual está concluído OU, só para progresso migrado de uma versão
     anterior (mig), se a fase que era a anterior na cadeia antiga (legacyRequires) está concluída. */
  const reqOk = (p, done, mig) =>
    p.requires.every((r) => done[r]) ||
    (mig && Array.isArray(p.legacyRequires) && p.legacyRequires.some((set) => set.every((r) => done[r])));
  /* Seções da versão 2 do progresso: seus bônus de XP já ganhos são preservados (contam no XP, sem seção equivalente). */
  const LEGACY_WORLDS = ["vila", "labirinto", "reino", "possibilidades", "redes"];
  /* Aceita só o que é coerente com o registro de fases; descarta o resto (dados antigos, inválidos ou adulterados). */
  function sanitize(raw) {
    const s = blank();
    if (!isObj(raw) || raw.v !== VERSION) return s;
    s.mig = raw.mig === true;
    const rd = isObj(raw.done) ? raw.done : {};
    /* Ponto fixo: a validade de uma fase pode depender de outra que vem depois na ordem do array (regra antiga). */
    for (let again = true; again; ) {
      again = false;
      for (const p of PHASES) {
        const d = rd[p.id];
        if (!s.done[p.id] && isObj(d) && reqOk(p, s.done, s.mig)) {
          s.done[p.id] = { at: Number.isFinite(d.at) ? d.at : 0, legacy: !!d.legacy };
          again = true;
        }
      }
    }
    const rp = isObj(raw.prog) ? raw.prog : {};
    for (const p of PHASES) {
      if (s.done[p.id] || !reqOk(p, s.done, s.mig) || !Array.isArray(rp[p.id])) continue;
      const have = rp[p.id].filter((e) => p.needs.includes(e));
      if (have.length) s.prog[p.id] = [...new Set(have)];
    }
    const rb = isObj(raw.bonus) ? raw.bonus : {};
    /* `keep`: bônus de seção ganho antes de uma reorganização. Mantém o XP já conquistado. */
    const rk = isObj(raw.keep) ? raw.keep : {};
    WORLDS.forEach((w) => {
      if (rb[w.id] !== true) return;
      if (w.fases.every((f) => s.done[f])) s.bonus[w.id] = true;
      else if (rk[w.id] === true) { s.bonus[w.id] = true; s.keep[w.id] = true; }
    });
    LEGACY_WORLDS.forEach((id) => { if (rb[id] === true && s.mig) s.bonus[id] = true; });
    const rr = isObj(raw.reviews) ? raw.reviews : {};
    for (const id of Object.keys(s.done)) {
      const n = rr[id];
      if (Number.isInteger(n) && n > 0) s.reviews[id] = Math.min(n, 9999);
    }
    const ra = isObj(raw.ach) ? raw.ach : {};
    ACHIEVEMENTS.forEach((a) => {
      if (Number.isFinite(ra[a.id])) s.ach[a.id] = ra[a.id];
    });
    s.legacy = raw.legacy === true;
    return s;
  }

  /* ---------- Migração do progresso salvo ----------
     v1 -> v2: as fases antigas 1.5 (peças) e 2.1 (distâncias) trocaram de lugar.
     v2 -> v3: a trilha foi expandida para 8 seções (~54 fases) e as 18 fases existentes foram reposicionadas.
     O conteúdo e as evidências de cada fase não mudaram: só o identificador (OLD_TO_NEW). Conclusão, evidências
     parciais, revisões e datas acompanham a fase. Conquistas, `legacy` e bônus de seção já ganhos são mantidos
     (os bônus antigos continuam contando no XP). Nada é apagado. */
  const SWAP = { "1.5": "2.1", "2.1": "1.5" };
  const OLD_TO_NEW = {"1.1": "3.1", "1.2": "3.2", "1.3": "3.4", "1.4": "4.1", "2.2": "4.3", "1.5": "4.4", "2.3": "4.5", "2.1": "4.6", "5.1": "4.7", "5.2": "4.8", "5.3": "4.9", "3.1": "6.4", "3.2": "6.7", "3.4": "7.7", "4.1": "8.1", "4.2": "8.2", "4.3": "8.3", "3.3": "8.5"};
  const remap = (o, map) => {
    if (!isObj(o)) return {};
    const out = {};
    for (const k of Object.keys(o)) out[map[k] || k] = o[k];
    return out;
  };
  function migrate(raw) {
    if (!isObj(raw)) return raw;
    if (raw.v === 1) {
      const keep = {};
      if (isObj(raw.bonus)) Object.keys(raw.bonus).forEach((w) => raw.bonus[w] === true && (keep[w] = true));
      raw = { ...raw, v: 2, done: remap(raw.done, SWAP), prog: remap(raw.prog, SWAP), reviews: remap(raw.reviews, SWAP), keep };
    }
    if (raw.v === 2) {
      /* Os bônus de seção da v2 (vila, labirinto…) ficam em `bonus` e passam a contar como bônus antigos. */
      raw = { ...raw, v: 3, mig: true, done: remap(raw.done, OLD_TO_NEW), prog: remap(raw.prog, OLD_TO_NEW), reviews: remap(raw.reviews, OLD_TO_NEW), keep: {} };
    }
    return raw;
  }

  /* ---------- Motor ---------- */
  /* io: { read(key) -> string|null, write(key, text) -> boolean, emit(detail), free: boolean, now() } */
  function create(io) {
    let s = blank(),
      persistent = true;
    const now = () => (io.now ? io.now() : Date.now());
    const emit = (events) => io.emit && events.length && io.emit({ events });

    const api = {
      WORLDS, PHASES, ACHIEVEMENTS, PAGES, WORLD_BONUS, XP_MAX, KEY,
      phase: (id) => BY_ID[id] || null,
      world: (id) => WORLD_BY_ID[id] || null,
      isFree: () => !!io.free,
      get persistent() { return persistent; },
      /* Testa se o armazenamento aceita gravação (chave descartável, removida em seguida), para o
         aviso "Armazenamento indisponível" aparecer já na primeira tela e não só após uma gravação. */
      probeStorage() {
        try {
          persistent = !!io.write(KEY + ".sonda", "1");
          io.write(KEY + ".sonda", null);
        } catch (e) {
          persistent = false;
        }
        return persistent;
      },
      isDone: (id) => !!s.done[id],
      doneCount: () => Object.keys(s.done).length,
      worldDone: (w) => WORLD_BY_ID[w].fases.every((f) => s.done[f]),
      isUnlocked: (id) => !!BY_ID[id] && BY_ID[id].requires.every((r) => s.done[r]),
      status(id) {
        if (!BY_ID[id]) return null;
        return s.done[id] ? "done" : api.isUnlocked(id) ? "available" : "locked";
      },
      /* Fases ainda não concluídas que impedem o desbloqueio. */
      missing: (id) => (BY_ID[id] ? BY_ID[id].requires.filter((r) => !s.done[r]).map((r) => BY_ID[r]) : []),
      /* Fase recomendada: a primeira disponível na ordem da jornada. */
      next: () => PHASES.find((p) => api.status(p.id) === "available") || null,
      /* Quais evidências da fase já foram registradas. */
      have: (id) => (s.done[id] ? [...BY_ID[id].needs] : s.prog[id] || []),
      reviews: (id) => s.reviews[id] || 0,
      doneAt: (id) => (s.done[id] ? s.done[id].at : 0),
      isLegacy: (id) => !!(s.done[id] && s.done[id].legacy),
      xp: () =>
        Math.min(
          XP_MAX,
          PHASES.reduce((t, p) => t + (s.done[p.id] ? p.xp : 0), 0) +
            WORLDS.reduce((t, w) => t + (s.bonus[w.id] ? WORLD_BONUS : 0), 0) +
            LEGACY_WORLDS.reduce((t, id) => t + (s.bonus[id] ? WORLD_BONUS : 0), 0),
        ),
      achievements: () => ACHIEVEMENTS.map((a) => ({ ...a, got: !!s.ach[a.id], at: s.ach[a.id] || 0 })),
      summary() {
        const nx = api.next();
        return {
          xp: api.xp(), xpMax: XP_MAX, done: api.doneCount(), total: PHASES.length,
          pct: Math.round((api.doneCount() / PHASES.length) * 100),
          worldsDone: WORLDS.filter((w) => api.worldDone(w.id)).length,
          next: nx, world: nx ? WORLD_BY_ID[nx.world] : null,
          ach: ACHIEVEMENTS.filter((a) => s.ach[a.id]).length,
          achTotal: ACHIEVEMENTS.length,
        };
      },
      /* Fases abrigadas por uma página, na ordem. */
      pagePhases: (page) => (PAGES[page] || []).map((id) => BY_ID[id]),

      /* Registra uma evidência. Devolve a lista de eventos gerados. */
      evidence(id) {
        if (io.free) return [];
        const events = [];
        let changed = false;
        for (const p of PHASES) {
          if (!p.needs.includes(id)) continue;
          if (s.done[p.id]) {
            s.reviews[p.id] = (s.reviews[p.id] || 0) + 1;
            events.push({ type: "revisao", phase: p.id, xp: 0 });
            changed = true;
          } else if (api.isUnlocked(p.id)) {
            const have = new Set(s.prog[p.id] || []);
            if (!have.has(id)) {
              have.add(id);
              s.prog[p.id] = [...have];
              changed = true;
            }
            if (p.needs.every((n) => have.has(n))) {
              events.push(...complete(p));
            }
          }
          /* fase bloqueada: evidência descartada de propósito */
        }
        if (changed) {
          events.push(...awardAchievements());
          save();
          emit(events);
        }
        return events;
      },
      reset() {
        s = blank();
        try { io.write(KEY, null); } catch (e) { /* ignore */ }
        emit([{ type: "reset" }]);
      },
      reload() {
        load();
        emit([{ type: "reload" }]);
      },
      /* Para testes e depuração. */
      _state: () => s,
    };

    function complete(p, silent) {
      const out = [];
      delete s.prog[p.id];
      s.done[p.id] = { at: now(), legacy: !!silent };
      out.push({ type: "fase", phase: p.id, xp: p.xp, silent: !!silent });
      const w = WORLD_BY_ID[p.world];
      if (api.worldDone(w.id) && !s.bonus[w.id]) {
        s.bonus[w.id] = true;
        out.push({ type: "mundo", world: w.id, xp: WORLD_BONUS, silent: !!silent });
      }
      return out;
    }
    function awardAchievements(silent) {
      const out = [];
      for (const a of ACHIEVEMENTS)
        if (!s.ach[a.id] && a.test(api)) {
          s.ach[a.id] = now();
          out.push({ type: "conquista", id: a.id, nome: a.nome, silent: !!silent });
        }
      return out;
    }
    function save() {
      try {
        persistent = !!io.write(KEY, JSON.stringify(s));
      } catch (e) {
        persistent = false;
      }
    }
    /* Progresso da versão anterior (graphos.trilha): reconhece só o que corresponde a evidências atuais. */
    function migrateLegacy() {
      let old;
      try { old = JSON.parse(io.read(LEGACY_KEY)); } catch (e) { return; }
      if (!isObj(old)) return;
      const have = new Set();
      if (isObj(old.metas)) Object.keys(old.metas).forEach((k) => old.metas[k] === true && have.add(`meta:${k}`));
      const ed = isObj(old.explorar) && Array.isArray(old.explorar.done) ? old.explorar.done : [];
      ed.forEach((d, i) => d === true && have.add(`explorar:${i}`));
      let any = false;
      for (const p of PHASES)
        if (api.isUnlocked(p.id) && p.needs.every((n) => have.has(n))) {
          complete(p, true);
          any = true;
        }
      if (any) {
        s.legacy = true;
        awardAchievements(true);
        save();
      }
    }
    function load() {
      let raw = null;
      try {
        const t = io.read(KEY);
        raw = t ? JSON.parse(t) : null;
      } catch (e) {
        raw = null;
      }
      const had = raw !== null;
      const antigo = isObj(raw) && (raw.v === 1 || raw.v === 2);
      s = sanitize(migrate(raw));
      if (antigo) {
        /* Cópia do progresso original (uma vez), para poder voltar atrás, e regravação no formato atual. */
        try { const bk = KEY + ".v" + raw.v; if (io.read(bk) === null) io.write(bk, JSON.stringify(raw)); } catch (e) { /* ignore */ }
        save();
      }
      if (!had) migrateLegacy();
      else {
        /* Conquistas sempre coerentes com as fases concluídas (sem anúncios). */
        const before = Object.keys(s.ach).length;
        awardAchievements(true);
        if (Object.keys(s.ach).length !== before) save();
      }
    }
    load();
    return api;
  }

  /* ---------- Integração com o navegador ---------- */
  const out = { WORLDS, PHASES, ACHIEVEMENTS, PAGES, create, sanitize, migrate, WORLD_BONUS, XP_MAX };
  root.GraphosJornada = out;
  const G = root.Graphos;
  if (G && typeof localStorage !== "undefined") {
    let free = false;
    try {
      free = new URLSearchParams(root.location ? root.location.search : "").get("livre") === "1";
    } catch (e) { /* ignore */ }
    const doc = root.document;
    G.jornada = create({
      free,
      read: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
      write: (k, v) => {
        try {
          if (v === null) localStorage.removeItem(k);
          else localStorage.setItem(k, v);
          return true;
        } catch (e) { return false; }
      },
      emit(detail) {
        if (!doc || !doc.dispatchEvent) return;
        const ev = new Event("graphos:jornada");
        ev.detail = detail;
        doc.dispatchEvent(ev);
      },
    });
    G.jornada.probeStorage();
    /* Mensagem curta para cada evento de recompensa. */
    G.jornada.say = (events) =>
      events
        .filter((e) => !e.silent)
        .map((e) => {
          if (e.type === "fase") return `Fase concluída: ${BY_ID[e.phase].nome} · +${e.xp} XP`;
          if (e.type === "mundo") return `Mundo concluído: ${WORLD_BY_ID[e.world].nome} · +${e.xp} XP`;
          if (e.type === "conquista") return `Conquista: ${e.nome}`;
          if (e.type === "revisao") return "Revisão registrada. Fases já concluídas não geram XP novamente.";
          return "";
        })
        .filter(Boolean);
    if (doc && doc.addEventListener)
      doc.addEventListener("graphos:jornada", (e) => {
        const ev = (e.detail && e.detail.events) || [];
        const fresh = ev.filter((x) => x.type === "fase" || x.type === "mundo" || x.type === "conquista");
        const msg = G.jornada.say(fresh.length ? fresh : []);
        if (msg.length && G.toast) G.toast(msg.join(" · "));
      });
    if (root.addEventListener)
      root.addEventListener("storage", (e) => {
        if (e.key === KEY || e.key === null) G.jornada.reload();
      });
  }
})(typeof window !== "undefined" ? window : globalThis);
