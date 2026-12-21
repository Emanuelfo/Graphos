/* [nucleo] Extraído de js/solucao.js (linhas 1-55) do site antigo, sem alteração de lógica. A parte de interface fica fora. */
/* Graphos / solução: busca da sequência de movimentos e visualização passo a passo. */
(function (G) {
  /* BFS no espaço de estados (conjuntos de casas ocupadas), logo o resultado é mínimo.
     Parte de qualquer posição `from` e busca a posição `target`, ambas { W: [casas], B: [casas] };
     assim também serve para dicas a partir da jogada atual do estudante. */
  G.solveSwapFrom = (g, from, target, cap = 400000) => {
    const idx = {};
    g.V.forEach((v, i) => (idx[v] = i));
    const W = from.W.map((v) => idx[v]),
      B = from.B.map((v) => idx[v]),
      A = g.V.map((v) => g.adj[v].map((u) => idx[u]));
    const key = (w, b) =>
      [...w].sort((x, y) => x - y).join(",") +
      "|" +
      [...b].sort((x, y) => x - y).join(",");
    const start = key(W, B),
      goal = key(
        target.W.map((v) => idx[v]),
        target.B.map((v) => idx[v]),
      );
    if (start === goal) return { moves: [], states: 1 };
    const parent = new Map([[start, null]]),
      queue = [[W, B, start]];
    for (let h = 0; h < queue.length; h++) {
      const [w, b, k0] = queue[h];
      if (parent.size > cap) return { error: "limite", states: parent.size };
      const occ = new Set([...w, ...b]);
      for (const col of ["W", "B"]) {
        const mine = col === "W" ? w : b;
        for (let j = 0; j < mine.length; j++)
          for (const to of A[mine[j]]) {
            if (occ.has(to)) continue;
            const w2 = w.slice(),
              b2 = b.slice();
            (col === "W" ? w2 : b2)[j] = to;
            const k = key(w2, b2);
            if (parent.has(k)) continue;
            parent.set(k, { prev: k0, f: mine[j], t: to, c: col });
            if (k === goal) {
              const moves = [];
              for (let c = k; parent.get(c); c = parent.get(c).prev) {
                const s = parent.get(c);
                moves.push({ f: g.V[s.f], t: g.V[s.t], c: s.c });
              }
              return { moves: moves.reverse(), states: parent.size };
            }
            queue.push([w2, b2, k]);
          }
      }
    }
    return { error: "nosol", states: parent.size };
  };
  /* Troca de peças: as brancas terminam onde começaram as pretas e vice-versa. */
  G.solveSwap = (g, pieces, cap = 400000) =>
    G.solveSwapFrom(g, pieces, { W: pieces.B, B: pieces.W }, cap);
})(window.Graphos);
