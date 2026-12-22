/* Graphos / guarini-nucleo: matemática do problema dos Cavalos de Guarini e de suas derivações.
   Módulo PURO (sem DOM): roda no navegador (window.Graphos.guarini) e no Node (globalThis.GraphosGuarini),
   o que permite verificar cada instância da trilha por testes automatizados (tests/guarini.test.mjs).

   MODELO DE UMA INSTÂNCIA (cfg)
     rows, cols     tabuleiro retangular; casas "A1".. (letra = linha, número = coluna), como no resto do Graphos.
     removed        casas que NÃO existem (tabuleiro incompleto).
     cut / extra    arestas do grafo do cavalo removidas / acrescentadas ([[a, b], ...]).
     graph          alternativa ao tabuleiro: { nodes: [{ id, x, y }], edges: [[a, b], ...] } (grafo irregular).
     W, B           casas iniciais das peças brancas e pretas.
     goal           posição final desejada { W, B }; se ausente, é a TROCA: as brancas terminam onde começaram
                    as pretas e vice-versa.
     forbid         restrição opcional { W: [casas], B: [casas] }: casas PROIBIDAS a cada cor (zona reservada à outra).

   REGRAS DE MOVIMENTO (as mesmas do enunciado exibido ao estudante)
     1. Cada casa abriga no máximo uma peça. Não existem capturas.
     2. Em cada movimento, UMA peça (de qualquer cor) vai para uma casa VAZIA ligada à sua casa por uma aresta.
        Não é preciso alternar as cores.
     3. Peças da mesma cor são indistinguíveis: o que importa é o CONJUNTO de casas ocupadas por cada cor.
     4. Se existir `forbid`, uma peça não pode entrar nas casas proibidas à sua cor. */
(function (root) {
  const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const cid = (r, c) => String.fromCharCode(65 + r) + (c + 1);
  const parse = (id) => ({ r: id.charCodeAt(0) - 65, c: parseInt(id.slice(1), 10) - 1 });
  const uniq = (a) => [...new Set(a)];
  const same = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

  /* ---------- Grafo ---------- */
  function build(cfg) {
    const adj = {};
    let V;
    let pos = null;
    if (cfg.graph) {
      V = cfg.graph.nodes.map((n) => n.id);
      V.forEach((v) => (adj[v] = []));
      cfg.graph.edges.forEach(([a, b]) => {
        if (a !== b && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); }
      });
      pos = Object.fromEntries(cfg.graph.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    } else {
      const gone = new Set(cfg.removed || []);
      V = [];
      for (let r = 0; r < cfg.rows; r++)
        for (let c = 0; c < cfg.cols; c++) if (!gone.has(cid(r, c))) V.push(cid(r, c));
      const has = new Set(V);
      V.forEach((v) => {
        const { r, c } = parse(v);
        adj[v] = KN.map(([dr, dc]) => cid(r + dr, c + dc)).filter((u) => {
          const q = parse(u);
          return q.r >= 0 && q.c >= 0 && q.r < cfg.rows && q.c < cfg.cols && has.has(u);
        });
      });
      (cfg.cut || []).forEach(([a, b]) => {
        if (adj[a]) adj[a] = adj[a].filter((x) => x !== b);
        if (adj[b]) adj[b] = adj[b].filter((x) => x !== a);
      });
      (cfg.extra || []).forEach(([a, b]) => {
        if (adj[a] && adj[b] && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); }
      });
    }
    const E = [];
    const ord = Object.fromEntries(V.map((v, i) => [v, i]));
    V.forEach((a) => adj[a].forEach((b) => ord[a] < ord[b] && E.push([a, b])));
    return { V, adj, E, pos };
  }

  function bfs(g, s) {
    const d = { [s]: 0 }, pr = { [s]: null }, q = [s];
    for (let h = 0; h < q.length; h++)
      for (const u of g.adj[q[h]]) if (!(u in d)) { d[u] = d[q[h]] + 1; pr[u] = q[h]; q.push(u); }
    return { d, pr };
  }
  function components(g) {
    const seen = new Set(), out = [];
    for (const v of g.V) if (!seen.has(v)) {
      const c = Object.keys(bfs(g, v).d);
      c.forEach((x) => seen.add(x));
      out.push(c);
    }
    return out;
  }
  /* O grafo do cavalo é bipartido (cada salto troca a cor da casa): 2-coloração por BFS, se existir. */
  function bipartition(g) {
    const col = {};
    for (const s of g.V) {
      if (s in col) continue;
      col[s] = 0;
      const q = [s];
      for (let h = 0; h < q.length; h++)
        for (const u of g.adj[q[h]]) {
          if (!(u in col)) { col[u] = 1 - col[q[h]]; q.push(u); }
          else if (col[u] === col[q[h]]) return null;
        }
    }
    return col;
  }

  /* ---------- Metas ---------- */
  const goalOf = (cfg) => cfg.goal || { W: cfg.B, B: cfg.W };
  const key = (w, b) => [...w].sort().join(",") + "|" + [...b].sort().join(",");
  const stateKey = (st) => key(st.W, st.B);

  /* Valida a instância: coerência de casas, ocupação e cardinalidades. Devolve lista de erros (vazia = ok). */
  function check(cfg) {
    const err = [], g = build(cfg), has = new Set(g.V), goal = goalOf(cfg);
    const all = [...cfg.W, ...cfg.B], all2 = [...goal.W, ...goal.B];
    if (cfg.W.length !== goal.W.length || cfg.B.length !== goal.B.length) err.push("A meta tem quantidade de peças diferente da posição inicial.");
    if (new Set(all).size !== all.length) err.push("Duas peças começam na mesma casa.");
    if (new Set(all2).size !== all2.length) err.push("Duas peças terminam na mesma casa.");
    [...all, ...all2].forEach((v) => !has.has(v) && err.push(`A casa ${v} não existe nesta instância.`));
    if (cfg.forbid) {
      ["W", "B"].forEach((c) => {
        const f = cfg.forbid[c];
        if (f) [...cfg[c], ...goal[c]].forEach((v) => f.includes(v) && err.push(`A casa ${v} é proibida às peças ${c === "W" ? "brancas" : "pretas"}, mas faz parte da posição inicial ou da meta delas.`));
      });
    }
    return err;
  }

  /* ---------- Movimentos legais a partir de um estado ---------- */
  function legalMoves(g, st, cfg) {
    const occ = new Set([...st.W, ...st.B]), out = [];
    ["W", "B"].forEach((c) => {
      const z = cfg && cfg.forbid && cfg.forbid[c] ? new Set(cfg.forbid[c]) : null;
      st[c].forEach((f) => g.adj[f].forEach((t) => {
        const meio = cfg && cfg.entre && cfg.entre[f + ">" + t];
        if (!occ.has(t) && (!z || !z.has(t)) && !(meio && meio.some((v) => occ.has(v)))) out.push({ c, f, t });
      }));
    });
    return out;
  }
  const apply = (st, m) => ({ ...st, [m.c]: st[m.c].map((v) => (v === m.f ? m.t : v)) });

  /* Reproduz uma sequência de movimentos [{c,f,t}]. Devolve { ok, state, solved, bad: { i, why } }. */
  function play(cfg, moves, g0) {
    const g = g0 || build(cfg), goal = goalOf(cfg);
    let st = { W: [...cfg.W], B: [...cfg.B] };
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      const why = illegal(g, st, m, cfg);
      if (why) return { ok: false, state: st, solved: false, bad: { i, why } };
      st = apply(st, m);
    }
    return { ok: true, state: st, solved: same(st.W, goal.W) && same(st.B, goal.B), bad: null };
  }
  function illegal(g, st, m, cfg) {
    if (!st[m.c] || !st[m.c].includes(m.f)) return `não há peça ${m.c === "W" ? "branca" : "preta"} em ${m.f}`;
    if (!g.adj[m.f] || !g.adj[m.f].includes(m.t)) return `${m.f} e ${m.t} não estão ligadas`;
    if ([...st.W, ...st.B].includes(m.t)) return `${m.t} já está ocupada`;
    const z = cfg && cfg.forbid && cfg.forbid[m.c];
    if (z && z.includes(m.t)) return `${m.t} é proibida a esta cor`;
    return null;
  }

  /* ---------- Solver exato (busca em largura no espaço de estados) ----------
     Devolve { status: "ok" | "impossible" | "limit", min, moves, countMin, states, reachable }.
       min       menor número de movimentos;  moves  UMA sequência mínima.
       countMin  quantas sequências de movimentos distintas têm comprimento mínimo.
       states    estados explorados;  reachable  quantos estados são alcançáveis a partir do início.
     "impossible" só é devolvido depois de esgotar TODOS os estados alcançáveis (prova por exaustão). */
  function solve(cfg, opt = {}) {
    const g = opt.graph || build(cfg), goal = goalOf(cfg), cap = opt.cap || 600000;
    const start = { W: [...cfg.W], B: [...cfg.B] };
    const k0 = stateKey(start), kg = key(goal.W, goal.B);
    const dist = new Map([[k0, 0]]), ways = new Map([[k0, 1]]), par = new Map([[k0, null]]);
    let layer = [start], d = 0, found = k0 === kg;
    while (layer.length && !found) {
      const next = [];
      for (const st of layer) {
        if (dist.size > cap) return { status: "limit", states: dist.size };
        const ks = stateKey(st);
        for (const m of legalMoves(g, st, cfg)) {
          const s2 = apply(st, m), k2 = stateKey(s2);
          if (!dist.has(k2)) {
            dist.set(k2, d + 1); ways.set(k2, ways.get(ks)); par.set(k2, { p: ks, m });
            next.push(s2);
          } else if (dist.get(k2) === d + 1) ways.set(k2, ways.get(k2) + ways.get(ks));
        }
      }
      d++;
      if (dist.size > cap) return { status: "limit", states: dist.size };
      if (dist.has(kg)) found = true;
      layer = next;
    }
    if (!found && !dist.has(kg)) return { status: "impossible", states: dist.size, reachable: dist.size, min: null, moves: null, countMin: 0 };
    const moves = [];
    for (let k = kg; par.get(k); k = par.get(k).p) moves.push(par.get(k).m);
    moves.reverse();
    return { status: "ok", min: dist.get(kg), moves, countMin: ways.get(kg), states: dist.size, reachable: dist.size };
  }

  /* Distância mínima a partir de uma posição qualquer (para dicas): reaproveita solve com outro início. */
  function solveFrom(cfg, state, opt) { return solve({ ...cfg, W: state.W, B: state.B, goal: goalOf(cfg) }, opt); }

  /* Quantos estados existem no total (arranjos de n_W brancas e n_B pretas em n casas):
     C(n, nW) · C(n − nW, nB). É o espaço "bruto"; nem todos são alcançáveis. */
  const binom = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
  const stateSpace = (n, nW, nB) => binom(n, nW) * binom(n - nW, nB);

  /* Camadas da busca: quantos estados novos aparecem a cada movimento (para "Buscando soluções"). */
  function layers(cfg, maxDepth = 99, opt = {}) {
    const g = opt.graph || build(cfg), seen = new Set([stateKey({ W: cfg.W, B: cfg.B })]);
    let layer = [{ W: [...cfg.W], B: [...cfg.B] }];
    const out = [1];
    for (let d = 0; d < maxDepth && layer.length; d++) {
      const next = [];
      for (const st of layer) for (const m of legalMoves(g, st, cfg)) {
        const s2 = apply(st, m), k = stateKey(s2);
        if (!seen.has(k)) { seen.add(k); next.push(s2); }
      }
      if (next.length) out.push(next.length);
      layer = next;
    }
    return out;
  }

  /* Limite inferior: soma, por cor, do menor custo de ligar cada peça a uma casa-meta (atribuição ótima por força
     bruta; poucas peças) usando distâncias individuais no grafo, IGNORANDO as outras peças.
     Devolve null se alguma peça não alcança nenhuma meta. */
  function lowerBound(cfg, g0) {
    const g = g0 || build(cfg), goal = goalOf(cfg);
    let total = 0;
    for (const c of ["W", "B"]) {
      const from = cfg[c], to = goal[c];
      const D = from.map((f) => { const d = bfs(g, f).d; return to.map((t) => (t in d ? d[t] : Infinity)); });
      let best = Infinity;
      const perm = (i, used, sum) => {
        if (sum >= best) return;
        if (i === from.length) { best = sum; return; }
        for (let j = 0; j < to.length; j++) if (!used.has(j)) { used.add(j); perm(i + 1, used, sum + D[i][j]); used.delete(j); }
      };
      perm(0, new Set(), 0);
      if (!Number.isFinite(best)) return null;
      total += best;
    }
    return total;
  }
  /* Paridade: no grafo bipartido, cada movimento muda a "cor" da casa. Logo o número de movimentos de um
     percurso entre duas casas tem a paridade de (cor da origem ≠ cor do destino). Devolve a paridade exigida
     para o total de movimentos de uma solução (0 par, 1 ímpar) ou null se o grafo não é bipartido. */
  function parity(cfg, g0) {
    const g = g0 || build(cfg), col = bipartition(g), goal = goalOf(cfg);
    if (!col) return null;
    let s = 0;
    for (const c of ["W", "B"]) {
      const a = cfg[c].reduce((t, v) => t + col[v], 0), b = goal[c].reduce((t, v) => t + col[v], 0);
      s += Math.abs(a - b);
    }
    return s % 2;
  }

  /* Espelhamentos (simetria) de uma casa num tabuleiro rows×cols. */
  const mirror = (id, rows, cols, axis) => { const { r, c } = parse(id); return axis === "h" ? cid(r, cols - 1 - c) : axis === "v" ? cid(rows - 1 - r, c) : cid(rows - 1 - r, cols - 1 - c); };

  const api = { cid, parse, build, bfs, components, bipartition, check, legalMoves, apply, play, solve, solveFrom, stateSpace, layers, lowerBound, parity, mirror, goalOf, same, binom, uniq, stateKey };
  root.GraphosGuarini = api;
  if (root.Graphos) root.Graphos.guarini = api;
})(typeof window !== "undefined" ? window : globalThis);
