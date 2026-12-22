/* [nucleo] Experimento "Cavalos de Guarini" em seis etapas: estado, requisitos e busca. Sem DOM.
   Tudo vive no projeto da bancada (G.project, chave "graphos.projeto", já sincronizada com a conta);
   o andamento fica em p.exp. Não toca na jornada, nas missões nem na carteira. */
(function (G) {
  const ETAPAS = ["Estrutura", "Regras", "Grafo", "Geometria", "Análise", "Solução"];
  const MAX_PECAS = 4, TETO = 200000;
  const chave = (a, b) => [a, b].sort().join("-");
  const andamento = () => ({ v: 1, iniciado: false, atual: 1, liberada: 1, testadas: [], arestas: [], arranjou: false, palpite: null, passo: 0, resultado: null });

  function novo() {
    const p = G.newProject("cavalos");
    p.structure = { rows: 3, cols: 3, active: G.allCells(3, 3) };
    p.exp = andamento();
    return p;
  }
  /* Aceita o que estiver salvo (inclusive um projeto importado do site antigo, sem p.exp). */
  function preparar(salvo) {
    const s = salvo && salvo.structure;
    if (!s || !Array.isArray(s.active) || !salvo.pieces || !salvo.rule || !G.rule(salvo)) return novo();
    if (!salvo.exp || salvo.exp.v !== 1) Object.assign(salvo, { exp: andamento(), kind: "cavalos", solution: null });
    return salvo;
  }

  /* Casas que precisam estar livres para uma peça deslizante ir de a até b. */
  function entre(p) {
    if (!["rook", "bishop", "queen"].includes(p.rule.type)) return null;
    const mapa = {}, rc = (id) => [id.charCodeAt(0) - 65, Number(id.slice(1)) - 1];
    for (const [a, b] of G.graph.of(p).E)
      for (const [de, para] of [[a, b], [b, a]]) {
        const [r, c] = rc(de), [R, C] = rc(para), n = Math.max(Math.abs(R - r), Math.abs(C - c));
        mapa[de + ">" + para] = Array.from({ length: n - 1 }, (_, i) => G.cellId(r + Math.sign(R - r) * (i + 1), c + Math.sign(C - c) * (i + 1)));
      }
    return mapa;
  }

  /* O que ainda falta para concluir a etapa n (null = pode avançar). */
  function pendencia(p, n) {
    const e = p.exp, g = G.graph.of(p), W = p.pieces.W.length, B = p.pieces.B.length;
    if (n === 1) {
      if (p.structure.active.length < 3) return "Deixe pelo menos 3 casas no tabuleiro.";
      if (!W || W !== B) return "Coloque a mesma quantidade de cavalos brancos e pretos (de 1 a " + MAX_PECAS + " de cada).";
    }
    if (n === 2) {
      if (!g.E.length) return "Com esta regra nenhuma casa se liga a outra. Escolha outra regra ou mude o tabuleiro.";
      if (e.testadas.length < 2) return "Teste a regra em " + (2 - e.testadas.length) + " casa(s): toque nela no tabuleiro.";
    }
    if (n === 3) {
      const falta = g.E.filter(([a, b]) => !e.arestas.includes(chave(a, b))).length;
      if (falta) return "Faltam " + falta + " aresta(s).";
    }
    if (n === 4) {
      if (!e.arranjou) return "Mude a disposição ou arraste um vértice.";
      if (e.palpite !== G.graph.components(g).length) return "Responda corretamente quantas componentes o grafo tem.";
    }
    if (n === 5 && !(g.adj[p.origin] && g.adj[p.dest] && p.origin !== p.dest)) return "Escolha dois vértices diferentes para medir a distância.";
    if (n === 6 && !(e.resultado && e.resultado.status !== "limit")) return "Execute a busca da solução.";
    return null;
  }
  function concluir(p) {
    const e = p.exp;
    if (pendencia(p, e.atual)) return false;
    e.liberada = Math.max(e.liberada, e.atual + 1);
    if (e.atual < 6) e.atual++;
    return true;
  }

  /* Uma mudança reabre as etapas que dependem dela, preservando o que continua válido. */
  function alterar(p, nivel) {
    const e = p.exp;
    p.solution = null; e.resultado = null; e.passo = 0;
    if (nivel === "pecas") {
      if (pendencia(p, 1)) e.liberada = 1;
      else e.liberada = Math.min(e.liberada, 6);
      return;
    }
    const g = G.graph.of(p), validas = new Set(g.E.map(([a, b]) => chave(a, b)));
    e.arestas = e.arestas.filter((k) => validas.has(k));
    e.testadas = []; e.palpite = null; e.arranjou = false; p.positions = null;
    if (!g.adj[p.origin]) p.origin = null;
    if (!g.adj[p.dest]) p.dest = null;
    e.liberada = Math.min(e.liberada, nivel === "estrutura" ? 1 : 2);
  }

  /* Um ciclo de menor comprimento (lista de vértices) ou null. */
  function menorCiclo(g) {
    let melhor = null;
    for (const [a, b] of g.E) {
      const adj = { ...g.adj, [a]: g.adj[a].filter((v) => v !== b), [b]: g.adj[b].filter((v) => v !== a) };
      const c = G.graph.path({ V: g.V, adj }, a, b);
      if (c && (!melhor || c.length < melhor.length)) melhor = c;
    }
    return melhor;
  }

  /* Troca de cores no grafo do estudante, com o número mínimo de movimentos. */
  function resolver(p, teto = TETO) {
    const r = G.guarini.solve({ W: p.pieces.W, B: p.pieces.B, entre: entre(p) }, { graph: G.graph.of(p), cap: teto });
    p.exp.resultado = { status: r.status, states: r.states };
    p.exp.passo = 0;
    p.solution = r.status === "ok" ? { moves: r.moves, states: r.states } : null;
    if (r.status !== "limit") p.exp.liberada = 7;
    return r;
  }

  /* Posição das peças depois de k movimentos: { casa: "W" | "B" }. */
  function posicoes(p, k) {
    const m = G.pieceMap(p);
    ((p.solution && p.solution.moves) || []).slice(0, k).forEach((x) => { delete m[x.f]; m[x.t] = x.c; });
    return m;
  }

  G.experimento = { ETAPAS, MAX_PECAS, chave, novo, preparar, entre, pendencia, concluir, alterar, menorCiclo, resolver, posicoes };
})(window.Graphos);
