/* [nucleo] Extraído de js/analise.js (linhas 1-20) do site antigo, sem alteração de lógica. A parte de interface fica fora. */
/* Graphos / análise: propriedades matemáticas do grafo e caminho mínimo. */
(function (G) {
  /* Grau, componentes, ciclos independentes (μ = m − n + c), distâncias e diâmetro. */
  G.analyze = (g) => {
    const n = g.V.length, m = g.E.length, deg = g.V.map((v) => g.adj[v].length);
    const comps = G.graph.components(g), D = {};
    let diam = 0;
    for (const v of g.V) {
      D[v] = G.graph.bfs(g, v).d;
      for (const u in D[v]) diam = Math.max(diam, D[v][u]);
    }
    return {
      n, m, comps, D, diam, deg,
      dmin: Math.min(...deg), dmax: Math.max(...deg), davg: 2 * m / n,
      conn: comps.length === 1, cycles: m - n + comps.length,
      isolated: g.V.filter((v) => !g.adj[v].length),
    };
  };

  const matrixText = (g, sep) => [''].concat(g.V).join(sep) + '\n' + g.V.map((v) => [v].concat(g.V.map((u) => (g.adj[v].includes(u) ? 1 : 0))).join(sep)).join('\n');
  G.matrixText = matrixText;
})(window.Graphos);
