/* [nucleo] Extraído de js/grafo.js (linhas 1-48) do site antigo, sem alteração de lógica. A parte de interface fica fora. */
/* Graphos / grafo: vértices, arestas e adjacências geradas a partir da estrutura + regra. */
(function (G) {
  let cache = { key: '', graph: null };

  G.graph = {
    /* Estrutura + regra → grafo { V, adj, E }. Um vértice por elemento, uma aresta por relação. */
    build(p) {
      const rule = G.rule(p), els = G.elements(p.structure);
      const pos = new Map(els.map((e) => [e.r + ',' + e.c, e.id]));
      const at = (r, c) => pos.get(r + ',' + c) || null;
      const adj = {};
      els.forEach((e) => (adj[e.id] = rule.related(e, at)));
      const V = els.map((e) => e.id), order = Object.fromEntries(V.map((v, i) => [v, i])), E = [];
      for (const a of V) for (const b of adj[a]) if (order[a] < order[b]) E.push([a, b]);
      return { V, adj, E };
    },
    /* Mesmo grafo enquanto estrutura e regra não mudarem. */
    of(p) {
      const s = p.structure, key = `${s.rows}x${s.cols}|${s.active.join()}|${p.rule.type}|${p.rule.a},${p.rule.b}`;
      if (cache.key !== key) cache = { key, graph: G.graph.build(p) };
      return cache.graph;
    },
    /* Busca em largura: distâncias d e predecessores pr a partir de s. */
    bfs(g, s) {
      const d = { [s]: 0 }, pr = { [s]: null }, q = [s];
      for (let h = 0; h < q.length; h++) {
        for (const u of g.adj[q[h]]) if (!(u in d)) { d[u] = d[q[h]] + 1; pr[u] = q[h]; q.push(u); }
      }
      return { d, pr };
    },
    /* Caminho mínimo de a até b (lista de vértices) ou null. */
    path(g, a, b) {
      const { d, pr } = G.graph.bfs(g, a);
      if (!(b in d)) return null;
      const out = [];
      for (let v = b; v; v = pr[v]) out.unshift(v);
      return out;
    },
    /* Vértices de cada componente conexa. */
    components(g) {
      const seen = new Set(), comps = [];
      for (const v of g.V) if (!seen.has(v)) {
        const c = Object.keys(G.graph.bfs(g, v).d);
        c.forEach((x) => seen.add(x)); comps.push(c);
      }
      return comps;
    },
  };
})(window.Graphos);
