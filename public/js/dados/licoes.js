/* Graphos / licao-dados: definição das fases guiadas (G.licoes[idDaFase].etapas).
   As verdades (mínimos, impossibilidades, contagens) são calculadas em tempo de execução por G.guarini;
   tests/guarini.test.mjs confere, para cada instância, os valores que os enunciados afirmam. */
(function (G) {
  const N = G.guarini;
  const CL = { rows: 3, cols: 3, W: ["A1", "A3"], B: ["C1", "C3"] }; // Guarini clássico
  const T34 = { rows: 3, cols: 4, W: ["A1", "A4"], B: ["C1", "C4"] };
  const solveMin = (cfg) => N.solve(cfg).min;
  const gr = (nodes, edges, extra) => ({ graph: { nodes: nodes.map(([id, label, x, y]) => ({ id, label, x, y })), edges }, W: [], B: [], ...extra });
  const opts = (...a) => a;
  const rel = (m, base) => (m === null || m === undefined ? 2 : m > base ? 0 : m === base ? 1 : 0);
  const adjOf = (c, v) => c.g.adj[v];
  const mirrorOk = (cfg) => { const s = N.solve(cfg), mm = s.moves.map((m) => ({ c: m.c, f: N.mirror(m.f, cfg.rows, cfg.cols, "h"), t: N.mirror(m.t, cfg.rows, cfg.cols, "h") })); return N.play(cfg, mm).solved; };

  const amigos = gr([["a", "Ana", 60, 40], ["b", "Bia", 190, 40], ["c", "Caio", 125, 120], ["d", "Duda", 255, 120], ["e", "Edu", 330, 40]], [["a", "b"], ["a", "c"], ["b", "c"], ["c", "d"], ["d", "e"]]);
  const duas = gr([["p", "P", 40, 40], ["q", "Q", 140, 40], ["r", "R", 90, 120], ["s", "S", 250, 40], ["t", "T", 250, 120]], [["p", "q"], ["q", "r"], ["p", "r"], ["s", "t"]]);
  const quad = (l) => gr([["A", l[0], 40, 40], ["B", l[1], 200, 40], ["C", l[2], 40, 120], ["D", l[3], 200, 120]], []);
  const b55 = (W) => ({ rows: 5, cols: 5, W: W || [], B: [] });
  const path5 = gr([1, 2, 3, 4, 5].map((k) => ["v" + k, "", 30 + 60 * (k - 1), 50]), [["v1", "v2"], ["v2", "v3"], ["v3", "v4"], ["v4", "v5"]], { W: ["v1"], B: ["v5"] });
  const star = gr([["v1", "", 110, 60], ["v2", "", 30, 20], ["v3", "", 190, 20], ["v4", "", 110, 130]], [["v1", "v2"], ["v1", "v3"], ["v1", "v4"]], { W: ["v2"], B: ["v3"] });
  const cyc = gr([["v1", "", 110, 10], ["v2", "", 190, 70], ["v3", "", 160, 150], ["v4", "", 60, 150], ["v5", "", 30, 70]], [["v1", "v2"], ["v2", "v3"], ["v3", "v4"], ["v4", "v5"], ["v5", "v1"]], { W: ["v1"], B: ["v3"] });
  const tri = gr([["v1", "", 30, 30], ["v2", "", 30, 130], ["v3", "", 100, 80], ["v4", "", 180, 80], ["v5", "", 250, 30], ["v6", "", 250, 130]], [["v1", "v2"], ["v2", "v3"], ["v3", "v1"], ["v3", "v4"], ["v4", "v5"], ["v5", "v6"], ["v6", "v4"]], { W: ["v1"], B: ["v6"] });
  const yn = (c) => (c.sol.status === "ok" ? 0 : 1);
  const SN = ["Sim, é possível", "Não, é impossível"];
  const swapRel = (cfg) => ({ ...cfg });

  G.licoes = {
    /* ---------- Seção 1: fundamentos dos grafos ---------- */
    "1.1": { etapas: [
      { t: "explica", titulo: "O que é um grafo?", cfg: amigos, blocos: ["Um <b>grafo</b> representa elementos e as conexões entre eles.", "Pense num grupo de amigos: cada pessoa é um ponto, e cada amizade é uma linha."] },
      { t: "escolha", cfg: amigos, texto: "A figura mostra cinco pessoas (os pontos) e linhas ligando quem é amigo. Um <b>grafo</b> é formado por…", opcoes: ["pontos e ligações entre eles", "apenas números", "apenas linhas, sem pontos", "somente tabelas de dados"], certa: 0, expl: "Há elementos e ligações entre eles." },
      { t: "explica", titulo: "O que são vértices?", cfg: amigos, vertices: ["a", "b", "c", "d", "e"], blocos: ["Cada ponto de um grafo é um <b>vértice</b>. Aqui, cada vértice é uma pessoa."] },
      { t: "marcar", cfg: amigos, texto: "Toque em <b>todos os vértices</b> desta representação.", alvo: (c) => c.g.V, expl: "Os cinco pontos são os vértices." },
      { t: "explica", titulo: "O que são arestas?", cfg: amigos, arestas: amigos.graph.edges, blocos: ["Cada linha que conecta dois vértices é uma <b>aresta</b>. Aqui, cada aresta é uma amizade."] },
      { t: "escolha", cfg: amigos, texto: "Qual destas é uma <b>aresta</b> desta figura?", opcoes: ["A linha entre Ana e Bia", "O ponto de Caio", "O nome de Duda", "O espaço entre Ana e Edu"], certa: 0, expl: "Aresta é a ligação entre dois vértices." },
      { t: "escolha", texto: "Qual destas situações é bem representada por pontos e ligações?", opcoes: ["Quem é amigo de quem numa turma", "A cor de uma camiseta", "O peso de uma mochila", "A temperatura às 15h"], certa: 0, expl: "Há elementos (pessoas) e relações entre eles (amizade): é a estrutura de um grafo." },
    ] },
    "1.2": { etapas: [
      { t: "numero", cfg: amigos, texto: "Quantos <b>vértices</b> (pontos) tem este grafo?", valor: (c) => c.g.V.length, expl: "Há um vértice por pessoa." },
      { t: "numero", cfg: amigos, texto: "Quantas <b>arestas</b> (linhas) ele tem?", valor: (c) => c.g.E.length, errado: "Conte cada linha uma única vez." },
      { t: "marcar", cfg: amigos, texto: "O <b>grau</b> de um vértice é o número de arestas que saem dele. Toque no vértice de <b>maior grau</b>.", alvo: (c) => { const m = Math.max(...c.g.V.map((v) => c.g.adj[v].length)); return c.g.V.filter((v) => c.g.adj[v].length === m); }, expl: "Caio tem 3 ligações, mais que qualquer outro.", errado: "Conte as linhas que chegam em cada ponto." },
    ] },
    "1.3": { etapas: [
      { t: "ligar", cfg: quad(["Ana", "Bia", "Caio", "Duda"]), texto: "Ana é amiga de Bia e de Caio. Caio é amigo de Duda. Duda é amiga de Bia. <b>Ligue</b> os pares de amigos tocando em dois vértices.", alvo: () => [["A", "B"], ["A", "C"], ["C", "D"], ["D", "B"]], expl: "Cada relação de amizade virou uma aresta. Ana–Duda não são amigas, então não há aresta." },
      { t: "ligar", cfg: quad(["Praça", "Escola", "Mercado", "Parque"]), texto: "Há ruas entre Praça–Escola, Escola–Mercado e Mercado–Parque. Não há rua entre Praça e Mercado. Construa o mapa como um grafo.", alvo: () => [["A", "B"], ["B", "C"], ["C", "D"]], expl: "O grafo é uma sequência de quatro pontos: um caminho simples." },
    ] },
    "1.4": { etapas: [
      { t: "numero", cfg: duas, texto: "Neste grafo, qual é o <b>grau</b> do vértice Q?", valor: (c) => c.g.adj.q.length, expl: "Q se liga a P e a R." },
      { t: "numero", cfg: duas, texto: "O grafo parece ter pedaços separados (<b>componentes conexas</b>). Quantas componentes ele tem?", valor: (c) => N.components(c.g).length, expl: "Um pedaço com P, Q, R e outro com S e T." },
      { t: "escolha", cfg: duas, texto: "É possível ir de P até T seguindo as arestas?", opcoes: ["Sim", "Não"], certa: 1, expl: "P e T estão em componentes diferentes: não existe caminho entre eles." },
    ] },
    "1.5": { etapas: [
      { t: "ligar", cfg: quad(["Casa", "Padaria", "Escola", "Praça"]), texto: "Situação do dia a dia: a Casa tem rua para a Padaria e para a Escola; a Padaria tem rua para a Praça; a Escola tem rua para a Praça. Represente como grafo.", alvo: () => [["A", "B"], ["A", "C"], ["B", "D"], ["C", "D"]], expl: "Agora você pode contar caminhos: de Casa à Praça há dois." },
      { t: "escolha", texto: "Num grafo de <b>metrô</b>, o que representam os vértices e as arestas?", opcoes: ["Vértices: estações; arestas: trechos de linha entre estações", "Vértices: trens; arestas: horários", "Vértices: passageiros; arestas: bilhetes", "Vértices: linhas; arestas: cores"], certa: 0, expl: "Modelar é escolher o que é ponto e o que é ligação." },
      { t: "escolha", texto: "Numa rede social, quando duas pessoas se seguem mutuamente, isso vira…", opcoes: ["uma aresta entre dois vértices", "um vértice novo", "um grau", "um caminho"], certa: 0, expl: "As pessoas são vértices; a relação é a aresta." },
    ] },
    /* ---------- Seção 2: tabuleiro e cavalo ---------- */
    "2.1": { etapas: [
      { t: "marcar", cfg: { rows: 4, cols: 6, W: [], B: [] }, texto: "As linhas têm letras (A, B, …) e as colunas têm números. Toque na casa <b>B4</b> (linha B, coluna 4).", alvo: () => ["B4"], qualquer: true, expl: "Letra = linha, número = coluna." },
      { t: "numero", cfg: { rows: 4, cols: 6, W: [], B: [] }, texto: "Quantas casas tem este tabuleiro?", valor: (c) => c.cfg.rows * c.cfg.cols, expl: "4 linhas × 6 colunas = 24 casas." },
      { t: "marcar", cfg: { rows: 4, cols: 6, W: [], B: [] }, texto: "Toque na <b>casa do canto</b> oposto a A1 (última linha, última coluna).", alvo: () => ["D6"], qualquer: true, expl: "D6: linha D (a quarta), coluna 6." },
    ] },
    "2.2": { etapas: [
      { t: "marcar", cfg: b55(["C3"]), pecas: true, texto: "O cavalo está em C3. Toque numa casa para onde ele <b>pode saltar</b>.", alvo: (c) => adjOf(c, "C3"), qualquer: true, pecas: true, expl: "O salto é em L: duas casas numa direção e uma na perpendicular.", errado: "Conte duas casas em linha reta e depois uma para o lado." },
      { t: "escolha", cfg: b55(["C3"]), texto: "Qual descreve o movimento do cavalo?", opcoes: ["Duas casas em linha reta e uma para o lado (em L)", "Qualquer número de casas na diagonal", "Uma casa em qualquer direção", "Qualquer número de casas em linha reta"], certa: 0, expl: "Esse é o salto em L. O cavalo pode passar por cima de outras peças." },
    ] },
    "2.3": { etapas: [
      { t: "marcar", cfg: b55(["B3"]), texto: "O cavalo está em B3. <b>Marque todas</b> as casas para onde ele pode ir e confirme.", alvo: (c) => adjOf(c, "B3"), pecas: true, expl: "Os saltos em L que terminam dentro do tabuleiro.", errado: "Teste os 8 saltos possíveis e descarte os que saem do tabuleiro." },
      { t: "marcar", cfg: b55(["C3"]), texto: "Agora com o cavalo em C3 (centro): marque todos os destinos.", alvo: (c) => adjOf(c, "C3"), pecas: true, expl: "No centro, os 8 saltos cabem." },
    ] },
    "2.4": { etapas: [
      { t: "numero", cfg: b55(["A1"]), texto: "Quantos movimentos tem o cavalo no canto A1?", valor: (c) => adjOf(c, "A1").length, expl: "Só 2 dos 8 saltos permanecem dentro do tabuleiro." },
      { t: "numero", cfg: b55(["C3"]), texto: "E no centro, em C3?", valor: (c) => adjOf(c, "C3").length, expl: "Todos os 8." },
      { t: "escolha", texto: "Por que o canto tem menos movimentos?", opcoes: ["As bordas cortam os saltos que sairiam do tabuleiro", "O cavalo é mais fraco nos cantos", "Os cantos são casas escuras", "Há peças no caminho"], certa: 0, expl: "Os limites do tabuleiro eliminam saltos, por isso o grau varia." },
    ] },
    "2.5": { etapas: [
      { t: "numero", cfg: b55([]), texto: "Num tabuleiro 5×5, quantas casas oferecem <b>exatamente 8</b> movimentos ao cavalo?", valor: (c) => c.g.V.filter((v) => c.g.adj[v].length === 8).length, dica: "", expl: "São as 9 casas do miolo 3×3 (B2 a D4)." },
      { t: "escolha", cfg: b55([]), texto: "Qual posição inicial oferece <b>menos</b> movimentos?", opcoes: ["Um canto", "Uma casa do centro", "Uma casa da borda no meio do lado"], certa: 0, expl: "Canto: 2 movimentos; borda: 3 ou 4; centro: 8.", grafo: false },
    ] },
    /* ---------- Seção 3 (fases novas) ---------- */
    "3.3": { etapas: [
      { t: "ligar", cfg: { rows: 3, cols: 3, W: [], B: [] }, texto: "Neste tabuleiro 3×3, cada casa é um vértice. <b>Ligue</b> duas casas sempre que um salto de cavalo leva de uma à outra. (São 8 ligações no total.)", alvo: (c) => c.g.E, expl: "Pronto: esse é o grafo do cavalo no 3×3. Note que a casa B2 ficou sem ligações." },
      { t: "numero", cfg: { rows: 3, cols: 4, W: [], B: [] }, texto: "No tabuleiro 3×4, quantas arestas tem o grafo do cavalo?", valor: (c) => c.g.E.length, dica: "", expl: "Some os graus e divida por 2: cada aresta é contada duas vezes.", errado: "Dica: some os movimentos de cada casa e divida por 2." },
    ] },
    "3.5": { etapas: [
      { t: "escolha", cfg: { rows: 3, cols: 3, W: [], B: [] }, grafo: true, texto: "Veja o tabuleiro 3×3 com as arestas do cavalo. Como a casa B2 aparece no grafo?", opcoes: ["Como um vértice isolado (grau 0)", "Como vértice ligado a todas as outras casas", "Ela não existe no grafo", "Como uma aresta"], certa: 0, expl: "Nenhum salto de cavalo começa ou termina em B2." },
      { t: "numero", cfg: { rows: 3, cols: 3, W: [], B: [] }, grafo: true, texto: "Quantas <b>componentes conexas</b> tem esse grafo?", valor: (c) => N.components(c.g).length, expl: "Um anel de 8 casas e a casa B2 sozinha." },
      { t: "escolha", texto: "O que uma aresta do grafo do cavalo representa?", opcoes: ["Um salto de cavalo possível entre duas casas", "Uma casa do tabuleiro", "Uma peça", "Uma jogada obrigatória"], certa: 0, expl: "Tabuleiro e grafo contam a mesma história: casas são vértices, saltos são arestas." },
    ] },
    /* ---------- Seção 4 (fase nova) ---------- */
    "4.2": { etapas: [
      { t: "jogar", cfg: { rows: 3, cols: 4, W: ["A1"], B: [], goal: { W: ["C4"], B: [] } }, semDica: false, texto: "Leve o cavalo de A1 até C4 (marca no tabuleiro) por qualquer caminho.", expl: "Esse é um caminho possível." },
      { t: "jogar", cfg: { rows: 3, cols: 4, W: ["A1"], B: [], goal: { W: ["C4"], B: [] } }, difereDe: 0, texto: "Agora encontre um <b>outro caminho</b> diferente do anterior, de A1 a C4.", expl: "Existem muitos caminhos; eles podem ter comprimentos diferentes." },
      { t: "numero", cfg: { rows: 3, cols: 4, W: ["A1"], B: [], goal: { W: ["C4"], B: [] } }, texto: "Qual é o <b>menor</b> número de saltos possível de A1 a C4?", valor: (c) => N.bfs(c.g, "A1").d.C4, expl: "Achar um caminho é diferente de achar o mais curto." },
    ] },
    /* ---------- Seção 5: o problema original ---------- */
    "5.1": { etapas: [
      { t: "marcar", cfg: CL, pecas: true, texto: "No problema de Guarini (3×3), há 2 cavalos brancos (A1, A3) e 2 pretos (C1, C3). O objetivo é <b>trocá-los de lado</b>. Marque onde os cavalos <b>brancos</b> devem terminar.", alvo: (c) => c.cfg.B, expl: "As brancas devem ocupar C1 e C3; as pretas, A1 e A3." },
      { t: "escolha", cfg: CL, texto: "Qual destas jogadas <b>não</b> é permitida na posição inicial?", opcoes: ["A1 → B3", "A3 → C2", "C1 → A2", "A1 → C1"], certa: 3, expl: "De A1 para C1 não é um salto em L (e a casa está ocupada)." },
      { t: "escolha", texto: "Qual NÃO é uma regra deste problema?", opcoes: ["As cores precisam alternar os movimentos", "Cavalos não capturam", "Cada casa abriga no máximo um cavalo", "Cada movimento é um salto em L para uma casa vazia"], certa: 0, expl: "Neste problema qualquer cavalo pode se mover a cada vez; as cores não precisam alternar." },
    ] },
    "5.2": { etapas: [
      { t: "jogar", cfg: CL, livre: { movimentos: 6, duasCores: true }, texto: "Explore: faça pelo menos <b>6 movimentos</b>, mexendo cavalos das duas cores. Observe quantos movimentos legais existem em cada posição.", expl: "Repare que os cavalos parecem andar num anel." },
      { t: "numero", cfg: CL, texto: "Na <b>posição inicial</b>, quantos movimentos legais existem (somando todos os cavalos)?", valor: (c) => N.legalMoves(c.g, { W: c.cfg.W, B: c.cfg.B }, c.cfg).length, expl: "Cada um dos 4 cavalos tem 2 saltos livres." },
      { t: "escolha", cfg: CL, texto: "A casa central B2 nunca é usada. Por quê?", opcoes: ["Nenhum salto de cavalo começa ou termina nela", "A regra proíbe", "Está sempre ocupada", "Só cavalos pretos entram nela"], certa: 0, expl: "No grafo ela é isolada: grau 0." },
    ] },
    "5.3": { etapas: [
      { t: "jogar", cfg: CL, texto: "<b>Troque os cavalos de lado</b>: brancas em C1 e C3, pretas em A1 e A3. Use quantos movimentos precisar (e a Dica, se quiser).", expl: "Solucionado! Na próxima fase você vai planejar a sequência." },
    ] },
    "5.4": { etapas: [
      { t: "jogar", cfg: CL, pontos: { cada: 4, folga: 2 }, texto: "Em vez de resolver tudo de uma vez, <b>planeje por etapas</b>: alcance cada posição marcada no tabuleiro, uma de cada vez, em poucos movimentos.", expl: "Dividir um problema longo em etapas curtas torna o planejamento possível." },
      { t: "escolha", cfg: CL, texto: "Por que a <b>ordem</b> dos movimentos importa?", opcoes: ["Um cavalo parado numa casa do anel impede que outro passe: é preciso liberar o caminho antes", "A ordem não importa, só o número de movimentos", "Porque as cores precisam alternar", "Porque o cavalo branco sempre começa"], certa: 0, expl: "Uma jogada muda quais jogadas são possíveis depois." },
    ] },
    "5.5": { etapas: [
      { t: "julgar", cfg: CL, texto: "Avalie cada sequência de movimentos. Use <b>Ver no tabuleiro</b> e ande pelos movimentos para testar.", itens: (c) => { const m = c.sol.moves, bad = m.map((x, k) => (k === 5 ? { ...x, t: "B2" } : x)); return [{ moves: bad }, { moves: m.slice(0, m.length - 2) }, { moves: m }]; }, expl: "Validar é diferente de resolver: um movimento ilegal invalida a sequência inteira; uma sequência legal pode ainda não chegar à meta." },
    ] },
    "5.6": { etapas: [
      { t: "jogar", cfg: CL, diferente: true, texto: (c) => `Resolva novamente, mas <b>começando por um movimento diferente</b> de ${c.sol.moves[0].f} → ${c.sol.moves[0].t}.`, expl: "Há mais de um jeito de resolver." },
      { t: "escolha", cfg: CL, texto: "Quantas soluções com o <b>número mínimo</b> de movimentos existem?", opcoes: ["Só uma", "Exatamente duas", "Algumas dezenas", "Mais de um milhão"], certa: (c) => (c.sol.countMin === 1 ? 0 : c.sol.countMin === 2 ? 1 : c.sol.countMin < 1000 ? 2 : 3), expl: (c) => `A busca contou ${c.fmt(c.sol.countMin)} sequências mínimas diferentes (de ${c.sol.min} movimentos): a ordem dos movimentos pode variar muito.` },
    ] },
    "5.7": { etapas: [
      { t: "numero", cfg: CL, texto: (c) => `Considere a solução mínima calculada (${c.sol.min} movimentos): ${c.sol.moves.map((m, k) => `${k + 1}. ${m.f}→${m.t}`).join("  ")}. Quantos desses movimentos são das <b>brancas</b>?`, valor: (c) => c.sol.moves.filter((m) => m.c === "W").length, expl: "Conte as peças brancas na lista." },
      { t: "escolha", cfg: CL, texto: (c) => `Somando a distância individual de cada cavalo até seu destino, obtém-se ${N.lowerBound(c.cfg, c.g)} movimentos (<b>limite inferior</b>). Mas o mínimo real é ${c.sol.min}. Por quê?`, opcoes: ["Os cavalos se bloqueiam no anel de 8 casas e precisam girar juntos", "O limite inferior está errado", "Os cavalos pretos andam mais devagar", "A regra obriga movimentos extras"], certa: 0, expl: "O limite inferior ignora os outros cavalos; no anel eles se atrapalham." },
      { t: "texto", cfg: CL, min: 40, texto: "Explique, com suas palavras, por que é preciso mais movimentos do que a soma das distâncias individuais.", modelo: "cada cavalo só pode saltar para casas vazias e os cavalos giram num anel de 8 casas sem se ultrapassar; então um bloqueia o outro e todos precisam girar em conjunto, o que soma mais movimentos." },
    ] },
    /* ---------- Seção 6: derivações regulares ---------- */
    "6.1": { etapas: [
      { t: "escolha", cfg: { ...CL, W: ["A1"], B: ["C3"] }, texto: "Com <b>um cavalo de cada cor</b> nos cantos opostos A1 e C3, quantos movimentos você prevê para trocá-los?", opcoes: ["4", "8", "12", "16"], certa: (c) => ["4", "8", "12", "16"].indexOf(String(c.sol.min)), expl: (c) => `O mínimo é ${c.sol.min}: cada cavalo percorre 4 casas do anel, um movimento de cada vez.` , errado: "Lembre que cada movimento move um único cavalo." },
      { t: "jogar", cfg: { ...CL, W: ["A1"], B: ["C3"] }, limite: "min", texto: "Agora faça a troca com <b>exatamente o número mínimo</b> de movimentos.", expl: "Os dois cavalos giram no mesmo sentido, sem se bloquear." },
      { t: "numero", cfg: { ...CL, W: ["A1"], B: ["C3"] }, texto: "Com 2 cavalos de cada cor o mínimo é maior. Quantos movimentos <b>a mais</b> (em relação à versão de 1 contra 1)?", valor: () => solveMin(CL) - solveMin({ ...CL, W: ["A1"], B: ["C3"] }), expl: "Dobrar as peças mais que dobra a dificuldade? Aqui, exatamente dobrou o mínimo." },
    ] },
    "6.2": { etapas: [
      { t: "escolha", cfg: { ...CL, W: ["A1", "A2"], B: ["C2", "C3"] }, texto: "Brancas em A1 e A2; pretas em C2 e C3. Comparada ao original (16 movimentos), esta troca precisa de…", opcoes: ["Menos movimentos", "O mesmo número", "Mais movimentos"], certa: (c) => { const m = c.sol.min, b = solveMin(CL); return m < b ? 0 : m === b ? 1 : 2; }, expl: (c) => `O mínimo calculado é ${c.sol.min}.` },
      { t: "escolha", cfg: { ...CL, W: ["A1", "B1"], B: ["C3", "C2"] }, texto: "Brancas em A1 e B1; pretas em C3 e C2. E esta?", opcoes: ["Menos movimentos", "O mesmo número", "Mais movimentos"], certa: (c) => { const m = c.sol.min, b = solveMin(CL); return m < b ? 0 : m === b ? 1 : 2; }, expl: (c) => `O mínimo calculado é ${c.sol.min}: a posição inicial muda o problema.` },
      { t: "jogar", cfg: { ...CL, W: ["A1", "B1"], B: ["C3", "C2"] }, limite: "min", texto: "Resolva a segunda configuração com o <b>número mínimo</b> de movimentos.", expl: "Mesma regra, outra posição inicial, outro mínimo." },
      { t: "texto", min: 40, texto: "Formule uma conclusão: o que a posição inicial muda no problema?", modelo: "o mínimo depende de onde as peças começam em relação ao anel de 8 casas; duas posições iniciais com as mesmas regras podem exigir quantidades bem diferentes de movimentos." },
    ] },
    "6.3": { etapas: [
      { t: "jogar", cfg: { ...CL, goal: { W: ["C2", "B1"], B: ["A2", "B3"] } }, limite: "min", texto: "A <b>meta mudou</b>: alcance as marcas (não é mais a troca). Use o menor número de movimentos.", expl: (c) => `O mínimo para essa meta é só ${c.sol.min}.` },
      { t: "escolha", texto: "O mínimo caiu de 16 para menos. O que isso mostra?", opcoes: ["O mínimo depende da meta, não só do tabuleiro e das peças", "Os cavalos ficaram mais fortes", "A regra mudou", "Isso é um erro"], certa: 0, expl: "A troca completa é só uma das metas possíveis." },
      { t: "escolha", cfg: { ...CL, goal: { W: ["A2", "C2"], B: ["A1", "A3"] } }, texto: "Nova meta: brancas em A2 e C2; pretas em A1 e A3. Essa meta pode ser alcançada?", opcoes: ["Sim", "Não"], certa: (c) => (c.sol.status === "ok" ? 0 : 1), expl: (c) => (c.sol.status === "ok" ? `Sim, em ${c.sol.min} movimentos.` : `Não: a busca percorreu as ${c.fmt(c.sol.reachable)} posições alcançáveis e nenhuma é essa meta. (Na seção 8 você descobrirá por quê.)`), errado: "Pense nos cavalos girando no anel." },
    ] },
    "6.5": { etapas: [
      { t: "numero", cfg: { rows: 3, cols: 4, W: ["A1", "A2", "A3"], B: ["C2", "C3", "C4"] }, texto: "No tabuleiro 3×4 (12 casas), de quantas maneiras 3 brancas e 3 pretas podem ocupar casas diferentes? (escolha as 3 casas das brancas e, entre as restantes, as 3 das pretas)", valor: () => N.stateSpace(12, 3, 3), dica: "", expl: "C(12,3) × C(9,3) = 220 × 84 = 18.480 posições possíveis.", errado: "Calcule C(12,3) e depois C(9,3), e multiplique." },
      { t: "jogar", cfg: { rows: 3, cols: 4, W: ["A1", "A2", "A3"], B: ["C2", "C3", "C4"] }, texto: "Resolva a troca com 3 cavalos de cada cor. É longo: use Dica e Desfazer à vontade.", expl: (c) => `Resolvido. O mínimo é ${c.sol.min} movimentos.` },
      { t: "escolha", cfg: { rows: 3, cols: 4, W: ["A1", "A2", "A3"], B: ["C2", "C3", "C4"] }, texto: (c) => `Com 3+3 o mínimo é ${c.sol.min}; com 2+2 neste tabuleiro (A1,A4 / C1,C4) é ${solveMin(T34)}. Mais cavalos…`, opcoes: ["aumentam bastante o número de posições e o mínimo", "não mudam nada", "sempre facilitam o problema", "tornam o problema impossível"], certa: 0, expl: "O número de posições cresce rápido e as peças atrapalham umas às outras." },
    ] },
    "6.6": { etapas: [
      { t: "escolha", cfg: T34, texto: "Espelhando o tabuleiro 3×4 da esquerda para a direita, o movimento <b>A1 → B3</b> vira…", opcoes: ["A4 → B2", "A1 → B2", "C1 → B3", "A4 → B3"], certa: 0, expl: "Colunas 1↔4 e 2↔3 trocam entre si; as linhas ficam." },
      { t: "escolha", cfg: T34, texto: "A posição inicial (A1,A4 / C1,C4) e a meta são simétricas. Se espelharmos todos os movimentos de uma solução, ela continua sendo solução?", opcoes: ["Sim", "Não"], certa: (c) => (mirrorOk(c.cfg) ? 0 : 1), expl: "Configuração simétrica: o espelho de uma solução é outra solução." },
      { t: "escolha", cfg: { rows: 3, cols: 4, W: ["A1", "B1"], B: ["A4", "B3"] }, texto: "Agora uma configuração <b>sem simetria</b> (A1,B1 / A4,B3). Espelhar uma solução ainda resolve esta mesma configuração?", opcoes: ["Sim", "Não"], certa: (c) => (mirrorOk(c.cfg) ? 0 : 1), expl: "Sem simetria, o espelho leva para outra configuração: a simetria da instância é que garante a propriedade." },
    ] },
    "6.8": { etapas: [
      { t: "escolha", texto: "Que parâmetro do problema original (3×3, 2+2, troca) você vai variar?", opcoes: ["O tamanho do tabuleiro", "O número de cavalos", "A posição inicial", "Mais de um"], certa: "qualquer", expl: "Registrado. Monte a variação e calcule." },
      { t: "montar", inicio: { rows: 3, cols: 3, W: ["A1", "A3"], B: ["C1", "C3"] }, permite: { dim: true, max: 3 }, texto: "Monte sua <b>variação regular</b> (sem remover casas): ajuste o tamanho e posicione os cavalos (♘/♞ e toque nas casas). Depois calcule.", exige: ({ cfg, sol, base }) => (sol.status !== "ok" ? "Escolha uma variação que tenha solução para compará-la com o original." : cfg.rows === base.rows && cfg.cols === base.cols && N.same(cfg.W, base.W) && N.same(cfg.B, base.B) ? "Isso é o problema original: mude algo." : null), expl: ({ last }) => `Sua variação tem mínimo ${last.sol.min} (o original tem 16).` },
      { t: "texto", min: 50, texto: "Compare sua variação com o original e escreva uma <b>conclusão</b>: o que o resultado revela sobre o que você variou?", modelo: "relacione o parâmetro que mudou (tamanho, número de peças ou posição) com a mudança no mínimo de movimentos, apoiando-se nos números calculados." },
    ] },
    /* ---------- Seção 7: derivações irregulares ---------- */
    "7.1": { etapas: [
      { t: "escolha", cfg: T34, texto: "No tabuleiro 3×4 completo a troca (A1,A4 / C1,C4) exige 10 movimentos. Se <b>remover uma casa</b>, qual remoção você acha que mais atrapalha?", opcoes: ["Sem B1", "Sem B2", "Sem A2"], certa: (c) => { const v = ["B1", "B2", "A2"].map((x) => solveMin({ ...c.cfg, removed: [x] })); return v.indexOf(Math.max(...v)); }, expl: (c) => `Mínimos: sem B1 = ${solveMin({ ...c.cfg, removed: ["B1"] })}, sem B2 = ${solveMin({ ...c.cfg, removed: ["B2"] })}, sem A2 = ${solveMin({ ...c.cfg, removed: ["A2"] })}.`, errado: "Casas com poucas ligações são mais críticas." },
      { t: "jogar", cfg: { ...T34, removed: ["B2"] }, texto: "Resolva a troca no tabuleiro <b>sem B2</b> (casa removida).", expl: (c) => `O mínimo aqui é ${c.sol.min}.` },
      { t: "escolha", cfg: { ...T34, removed: ["B1"] }, texto: "Sem B1 o mínimo continua igual ao do tabuleiro completo. Por quê?", opcoes: ["Existe uma solução do mesmo tamanho que não passa por B1", "B1 nunca existiu", "Removida a casa, o problema fica mais fácil", "Porque B1 é escura"], certa: 0, expl: "Remover uma casa só atrapalha quando ela faz falta nos melhores caminhos." },
    ] },
    "7.2": { etapas: [
      { t: "escolha", cfg: T34, grafo: true, texto: "A figura mostra as arestas do cavalo em 3×4. Se uma única aresta for <b>bloqueada</b>, qual corte aumenta mais o mínimo (hoje 10)?", opcoes: ["A2–B4", "A2–C3", "A1–C2"], certa: (c) => { const v = [["A2", "B4"], ["A2", "C3"], ["A1", "C2"]].map((e) => solveMin({ ...c.cfg, cut: [e] })); return v.indexOf(Math.max(...v)); }, expl: (c) => `Mínimos: ${[["A2", "B4"], ["A2", "C3"], ["A1", "C2"]].map((e) => `${e.join("–")} = ${solveMin({ ...c.cfg, cut: [e] })}`).join(", ")}. A1 tem só 2 ligações; cortar uma pesa muito.` },
      { t: "montar", inicio: T34, permite: { arestas: true, pecas: false }, texto: "Toque em <b>Cortar aresta</b> e depois nas arestas: bloqueie caminhos até a troca ficar <b>impossível</b>. Calcule.", exige: ({ sol }) => (sol.status === "impossible" ? null : "Ainda há solução. Bloqueie mais caminhos (dica: prenda uma peça)."), dica: "Toque nas linhas do grafo para cortá-las.", expl: ({ last }) => `Sem solução: ${last.cfg.cut.length} aresta(s) cortada(s) bastaram.` },
      { t: "escolha", cfg: T34, texto: "Nenhum corte isolado torna a troca impossível. Quantas arestas, no mínimo, é preciso cortar?", opcoes: ["1", "2", "3", "4"], certa: (c) => { const E = c.g.E; for (const e of E) if (N.solve({ ...c.cfg, cut: [e] }).status === "impossible") return 0; for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) if (N.solve({ ...c.cfg, cut: [E[a], E[b]] }).status === "impossible") return 1; return 2; }, expl: "Duas arestas bastam quando elas isolam uma peça (por exemplo, as duas de A1)." },
    ] },
    "7.3": { etapas: [
      { t: "marcar", cfg: CL, pecas: true, texto: "No 3×3 original, marque todas as casas que o cavalo em <b>A1 consegue alcançar</b> (em quantos saltos forem).", alvo: (c) => Object.keys(N.bfs(c.g, "A1").d), expl: "B2 é inacessível a partir de A1 (e de qualquer casa)." },
      { t: "escolha", cfg: CL, texto: "B2 é inacessível. Mesmo assim, o problema original tem solução?", opcoes: ["Sim", "Não"], certa: (c) => (c.sol.status === "ok" ? 0 : 1), expl: "Sim: todas as peças e todas as metas estão na mesma região (o anel). Casas inacessíveis só atrapalham se fizerem falta." },
      { t: "escolha", cfg: { rows: 4, cols: 3, removed: ["B3", "C2"], W: ["A1", "A3"], B: ["D1", "D3"] }, texto: "Neste tabuleiro 4×3 foram removidas B3 e C2. A troca (A1,A3 / D1,D3) tem solução?", opcoes: ["Sim", "Não"], certa: (c) => (c.sol.status === "ok" ? 0 : 1), expl: (c) => `Não: o cavalo em A1 ficou sem nenhum salto (preso). A busca exaustiva (${c.fmt(c.sol.reachable)} posições) confirma.` },
      { t: "escolha", texto: "Qual afirmação está correta?", opcoes: ["Um grafo desconexo pode ter solução; depende de onde estão as peças e as metas", "Todo grafo desconexo torna a troca impossível", "Casas isoladas sempre tornam o problema impossível", "Só tabuleiros retangulares têm solução"], certa: 0, expl: "Foi o que o 3×3 mostrou: grafo desconexo e, ainda assim, solução." },
    ] },
    "7.4": { etapas: [
      { t: "escolha", cfg: { rows: 3, cols: 4, removed: ["A2"], W: ["A1", "B1"], B: ["A4", "B3"] }, texto: "Tabuleiro 3×4 <b>sem A2</b>. Brancas em A1,B1; pretas em A4,B3. A posição espelhada (esquerda↔direita) é: brancas A4,B4; pretas A1,B2. As duas precisam do mesmo número de movimentos?", opcoes: ["Sim, são espelhos", "Não necessariamente"], certa: (c) => { const m = c.cfg, mir = { ...m, W: m.W.map((v) => N.mirror(v, 3, 4, "h")), B: m.B.map((v) => N.mirror(v, 3, 4, "h")) }; return N.solve(m).min === N.solve(mir).min ? 0 : 1; }, expl: (c) => { const m = c.cfg, mir = { ...m, W: m.W.map((v) => N.mirror(v, 3, 4, "h")), B: m.B.map((v) => N.mirror(v, 3, 4, "h")) }; return `Mínimos: ${solveMin(m)} e ${solveMin(mir)}. O tabuleiro não é simétrico (falta A2, mas existe A3).`; } },
      { t: "jogar", cfg: { rows: 3, cols: 4, removed: ["A2"], W: ["A4", "B4"], B: ["A1", "B2"] }, texto: "Resolva a versão espelhada, no mesmo tabuleiro sem A2.", expl: (c) => `Resolvido em ${c.n} movimentos (mínimo ${c.sol.min}).` },
      { t: "escolha", texto: "Por que a ideia do espelho, que funcionava no 6.6, falhou aqui?", opcoes: ["O tabuleiro perdeu a simetria: o espelho de 'sem A2' seria 'sem A3'", "Os cavalos mudaram de cor", "O espelho só vale em 3×3", "As regras foram alteradas"], certa: 0, expl: "Simetria da instância inteira (tabuleiro, peças e meta) é a condição." },
    ] },
    "7.5": { etapas: [
      { t: "escolha", cfg: { ...T34, forbid: { W: ["B2", "B3"] } }, texto: "Restrição: as <b>brancas não podem entrar em B2 nem B3</b>. Comparado ao 3×4 livre (10 movimentos)…", opcoes: ["Mais movimentos", "O mesmo número", "Impossível"], certa: (c) => rel(c.sol.status === "ok" ? c.sol.min : null, solveMin(T34)), expl: (c) => (c.sol.status === "ok" ? `Mínimo ${c.sol.min}.` : "Sem solução.") },
      { t: "escolha", cfg: { ...T34, forbid: { W: ["B2"], B: ["B3"] } }, texto: "Restrição: brancas não entram em B2; pretas não entram em B3. E agora?", opcoes: ["Mais movimentos", "O mesmo número", "Impossível"], certa: (c) => rel(c.sol.status === "ok" ? c.sol.min : null, solveMin(T34)), expl: (c) => (c.sol.status === "ok" ? `Mínimo ${c.sol.min}.` : "Sem solução.") },
      { t: "escolha", cfg: { ...T34, forbid: { W: ["A2", "A3", "B2", "B3"] } }, texto: "Restrição: as brancas não podem entrar em A2, A3, B2 e B3. E agora?", opcoes: ["Mais movimentos", "O mesmo número", "Impossível"], certa: (c) => rel(c.sol.status === "ok" ? c.sol.min : null, solveMin(T34)), expl: "Sem essas casas, as brancas ficam sem caminho para o outro lado: a restrição fecha todas as rotas." },
      { t: "jogar", cfg: { ...T34, forbid: { W: ["B2"], B: ["B3"] } }, texto: "Resolva a versão com brancas sem B2 e pretas sem B3 (casas listradas).", expl: (c) => `Resolvido em ${c.n} movimentos (mínimo ${c.sol.min}).` },
    ] },
    "7.6": { etapas: [
      { t: "escolha", cfg: path5, texto: "Aqui o 'tabuleiro' é um <b>caminho</b> de 5 casas. Dá para trocar o cavalo branco (esquerda) com o preto (direita)?", opcoes: SN, certa: yn, expl: "Num caminho sem ramificações ninguém consegue passar pelo outro." },
      { t: "escolha", cfg: star, texto: "Agora uma <b>estrela</b>: um centro ligado a três pontas. Dá para trocar branco e preto?", opcoes: SN, certa: yn, expl: (c) => `Sim, em ${c.sol.min} movimentos: a terceira ponta serve de desvio.` },
      { t: "escolha", cfg: cyc, texto: "Um <b>ciclo</b> de 5 casas. Dá para trocar?", opcoes: SN, certa: yn, expl: (c) => `Sim, em ${c.sol.min} movimentos, girando pelo ciclo.` },
      { t: "escolha", cfg: tri, texto: "Dois triângulos ligados por uma ponte. Dá para trocar?", opcoes: SN, certa: yn, expl: (c) => `Sim, em ${c.sol.min} movimentos.` },
      { t: "jogar", cfg: star, texto: "Resolva a troca na estrela.", expl: (c) => `Resolvido em ${c.n} (mínimo ${c.sol.min}).` },
      { t: "escolha", texto: "O que o grafo precisa ter para permitir a troca de dois cavalos?", opcoes: ["Ramificação ou ciclo, para um deles se afastar e o outro passar", "Mais de 10 casas", "Ser retangular", "Ter só casas claras"], certa: 0, expl: "O problema continua sendo um grafo, mesmo sem formato de tabuleiro." },
    ] },
    "7.8": { etapas: [
      { t: "montar", inicio: { rows: 3, cols: 4, W: ["A1", "A4"], B: ["C1", "C4"] }, permite: { dim: true, casas: true, arestas: true, max: 3 }, prever: true, texto: "Crie um <b>desafio irregular</b>: remova casas e/ou corte arestas. Antes de calcular, <b>preveja</b> se terá solução.", exige: ({ cfg }) => (cfg.removed.length || cfg.cut.length ? null : "O desafio precisa ser irregular: remova uma casa ou corte uma aresta."), expl: ({ last }) => (last.sol.status === "ok" ? `Previsão correta: mínimo ${last.sol.min}.` : "Previsão correta: sem solução.") },
      { t: "texto", min: 50, texto: "Escreva o <b>enunciado</b> do seu desafio e justifique sua previsão.", modelo: "descreva o tabuleiro (casas removidas, arestas cortadas), as posições iniciais e a meta, e explique por que há (ou não) solução usando caminhos, conectividade ou o cálculo da busca." },
    ] },
    /* ---------- Seção 8 ---------- */
    "8.4": { etapas: [
      { t: "numero", cfg: CL, visual: "camadas", texto: "A busca em largura explora os estados por camadas: 1 movimento, 2 movimentos… O gráfico mostra quantos estados <b>novos</b> aparecem a cada camada. Quantos aparecem após o <b>1º movimento</b>?", valor: (c) => N.layers(c.cfg)[1], expl: "São os 8 movimentos legais da posição inicial." },
      { t: "numero", cfg: CL, visual: "camadas", texto: "Em qual camada (nº de movimentos) a busca encontra a troca (barra destacada)?", valor: (c) => c.sol.min, expl: "A primeira camada que contém a meta dá o mínimo." },
      { t: "escolha", cfg: CL, visual: "camadas", texto: "Por que a busca em largura garante o <b>menor</b> número de movimentos?", opcoes: ["Ela só chega à camada k depois de esgotar as camadas menores", "Ela escolhe sempre o melhor movimento", "Ela testa os movimentos ao acaso", "Ela ignora estados repetidos por sorte"], certa: 0, expl: "Camada por camada: a primeira vez que a meta aparece é no menor número de movimentos." },
      { t: "numero", cfg: CL, visual: "camadas", texto: "Somando todas as camadas, quantos estados diferentes a busca visitou (todas as posições alcançáveis)?", valor: (c) => N.layers(c.cfg).reduce((a, b) => a + b, 0), expl: "São menos que as 756 maneiras de pôr 2+2 cavalos em 9 casas." },
    ] },
    "8.6": { etapas: [
      { t: "escolha", cfg: { ...CL, goal: { W: ["A1", "C3"], B: ["C1", "A3"] } }, texto: "No 3×3, queremos brancas em A1 e C3 e pretas em C1 e A3 (cores alternadas ao redor do anel). Essa meta é alcançável a partir da posição inicial (marcas)?", opcoes: SN, certa: yn, expl: (c) => `Não. A busca exaustiva visitou as ${c.fmt(c.sol.reachable)} posições alcançáveis e a meta não aparece.` },
      { t: "numero", cfg: CL, texto: "Quantas posições existem ao todo com 2 brancas e 2 pretas nas 8 casas do anel? C(8,2) × C(6,2)", valor: () => N.stateSpace(8, 2, 2), expl: "28 × 15 = 420." },
      { t: "numero", cfg: CL, texto: "Quantas dessas posições são realmente <b>alcançáveis</b> a partir da posição inicial?", valor: (c) => N.layers(c.cfg).reduce((a, b) => a + b, 0), expl: "280. As outras 140 (cores alternadas) formam um bloco separado, inalcançável daqui." },
      { t: "escolha", texto: "Qual propriedade explica a impossibilidade?", opcoes: ["Os cavalos giram no anel sem se ultrapassar, então a ordem cíclica das cores nunca muda", "Há casas demais", "As cores precisam alternar", "O centro B2 bloqueia"], certa: 0, expl: "Branca-branca-preta-preta nunca vira branca-preta-branca-preta: é um invariante." },
      { t: "texto", min: 50, texto: "Explique por que podemos afirmar que a meta é impossível <b>sem testar todas as sequências</b>.", modelo: "os quatro cavalos se movem apenas ao longo de um anel de 8 casas e nunca se ultrapassam; assim a ordem cíclica das cores é preservada, e a meta pedida tem outra ordem cíclica." },
    ] },
    "8.7": { etapas: [
      { t: "montar", inicio: { rows: 3, cols: 3, W: ["A1", "A3"], B: ["C1", "C3"] }, permite: { dim: true, casas: true, arestas: true, max: 3 }, guardar: "A", texto: "<b>Laboratório.</b> Monte a instância <b>A</b> (como quiser) e calcule.", exige: () => null, expl: ({ last }) => (last.sol.status === "ok" ? `A: mínimo ${last.sol.min}.` : "A: sem solução.") },
      { t: "montar", inicio: { rows: 3, cols: 4, W: ["A1", "A4"], B: ["C1", "C4"] }, permite: { dim: true, casas: true, arestas: true, max: 3 }, guardar: "B", texto: "Agora monte uma instância <b>B diferente</b> de A e calcule.", exige: ({ cfg, mem }) => (JSON.stringify(cfg) === JSON.stringify(mem.A.cfg) ? "B precisa ser diferente de A." : null), expl: ({ last }) => (last.sol.status === "ok" ? `B: mínimo ${last.sol.min}.` : "B: sem solução.") },
      { t: "escolha", texto: "Qual afirmação sobre A e B é <b>verdadeira</b>?", opcoes: (c) => { const a = c.mem.A.sol, b = c.mem.B.sol; return a.status === "ok" && b.status === "ok" ? ["A precisa de menos movimentos que B", "A e B precisam do mesmo número de movimentos", "A precisa de mais movimentos que B"] : ["As duas têm solução", "Só A tem solução", "Só B tem solução", "Nenhuma tem solução"]; }, certa: (c) => { const a = c.mem.A.sol, b = c.mem.B.sol; if (a.status === "ok" && b.status === "ok") return a.min < b.min ? 0 : a.min === b.min ? 1 : 2; return a.status === "ok" ? 1 : b.status === "ok" ? 2 : 3; }, expl: "Afirmação conferida com o cálculo exato." },
      { t: "texto", min: 80, texto: "<b>Relatório:</b> explique, com argumentos matemáticos (caminhos, conectividade, número de peças, simetria…), por que A e B têm esses resultados.", modelo: "relacione as diferenças de estrutura entre A e B (tamanho, casas removidas, arestas cortadas, peças) com os resultados do cálculo, justificando com grafos, caminhos ou invariantes." },
    ] },
  };
})(window.Graphos);
