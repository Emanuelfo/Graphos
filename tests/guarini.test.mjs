import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

/* Validação matemática das instâncias de Guarini usadas na trilha (seções 5-8).
   Cada afirmação dos enunciados (mínimos, impossibilidades, contagens) é conferida aqui por busca exaustiva. */
const ctx = vm.createContext({ console, window: undefined });
ctx.globalThis = ctx;
vm.runInContext(await readFile("js/nucleo/guarini.js", "utf8"), ctx);
const N = ctx.GraphosGuarini;
const CL = { rows: 3, cols: 3, W: ["A1", "A3"], B: ["C1", "C3"] };
const T34 = { rows: 3, cols: 4, W: ["A1", "A4"], B: ["C1", "C4"] };
const res = (c) => { const r = N.solve(c); return r.status === "ok" ? r.min : r.status === "impossible" ? "impossible" : r.status; };

test("núcleo: Guarini clássico 3×3 tem mínimo 16 (valor da literatura); sequência devolvida é válida", () => {
  const r = N.solve(CL);
  assert.equal(r.status, "ok");
  assert.equal(r.min, 16);
  assert.equal(r.moves.length, 16);
  assert.ok(N.play(CL, r.moves).solved);
  assert.ok(r.countMin > 1e6, "mais de um milhão de soluções mínimas");
});

test("núcleo: validação de sequências detecta movimento ilegal, ocupado, não adjacente e cor errada", () => {
  const bad = (m) => N.play(CL, m).bad;
  assert.ok(bad([{ c: "W", f: "A1", t: "B1" }]).why.includes("não estão ligadas"));
  assert.ok(bad([{ c: "W", f: "A3", t: "B1" }, { c: "B", f: "C3", t: "B1" }]).why.includes("ocupada"));
  assert.ok(bad([{ c: "B", f: "A1", t: "B3" }]).why.includes("não há peça"));
  assert.equal(N.play(CL, []).solved, false);
  assert.ok(N.play(CL, [{ c: "W", f: "A1", t: "B3" }]).ok);
});

test("estrutura do 3×3: anel de 8 casas + B2 isolada; grafo bipartido; paridade e limite inferior", () => {
  const g = N.build(CL);
  assert.equal(g.E.length, 8);
  assert.equal(N.components(g).length, 2);
  assert.equal(g.adj.B2.length, 0);
  assert.ok(N.bipartition(g));
  assert.equal(N.lowerBound(CL), 8);
  assert.equal(N.parity(CL), 0);
  assert.equal(N.solve(CL).min % 2, N.parity(CL));
});

test("invariante do anel: 420 = 280 + 140; só 280 alcançáveis; meta alternada (A1,C3|C1,A3) é impossível por exaustão", () => {
  assert.equal(N.stateSpace(8, 2, 2), 420);
  assert.equal(N.layers(CL).reduce((a, b) => a + b, 0), 280);
  const alt = N.solve({ ...CL, goal: { W: ["A1", "C3"], B: ["C1", "A3"] } });
  assert.equal(alt.status, "impossible");
  assert.equal(alt.reachable, 280);
  /* a partir da posição alternada, as outras 140 são alcançáveis (e só elas) */
  assert.equal(N.layers({ ...CL, W: ["A1", "C3"], B: ["C1", "A3"] }).reduce((a, b) => a + b, 0), 140);
  assert.equal(N.layers(CL)[1], 8);
});

test("seção 6: derivações regulares têm os mínimos afirmados", () => {
  assert.equal(res({ ...CL, W: ["A1"], B: ["C3"] }), 8);
  assert.equal(res({ ...CL, W: ["A1", "A2"], B: ["C2", "C3"] }), 16);
  assert.equal(res({ ...CL, W: ["A1", "B1"], B: ["C3", "C2"] }), 8);
  assert.equal(res({ ...CL, goal: { W: ["C2", "B1"], B: ["A2", "B3"] } }), 4);
  assert.equal(res({ ...CL, goal: { W: ["A2", "C2"], B: ["A1", "A3"] } }), "impossible");
  assert.equal(res(T34), 10);
  assert.equal(res({ rows: 3, cols: 4, W: ["A1", "A2", "A3"], B: ["C2", "C3", "C4"] }), 16);
  assert.equal(N.stateSpace(12, 3, 3), 18480);
  assert.equal(N.stateSpace(12, 2, 2), 2970);
});

test("simetria: o espelho de uma solução é solução quando a instância é simétrica, e não em geral", () => {
  const mir = (c) => { const m = N.solve(c).moves.map((x) => ({ c: x.c, f: N.mirror(x.f, 3, 4, "h"), t: N.mirror(x.t, 3, 4, "h") })); return N.play(c, m).solved; };
  assert.equal(mir(T34), true);
  assert.equal(mir({ rows: 3, cols: 4, W: ["A1", "B1"], B: ["A4", "B3"] }), false);
});

test("seção 7: tabuleiro incompleto, arestas cortadas, restrições e grafos irregulares", () => {
  assert.equal(res({ ...T34, removed: ["B1"] }), 10);
  assert.equal(res({ ...T34, removed: ["B2"] }), 12);
  assert.equal(res({ ...T34, removed: ["A2"] }), 18);
  assert.equal(res({ ...T34, cut: [["A2", "B4"]] }), 10);
  assert.equal(res({ ...T34, cut: [["A2", "C3"]] }), 12);
  assert.equal(res({ ...T34, cut: [["A1", "C2"]] }), 18);
  assert.equal(res({ ...T34, cut: [["A1", "B3"], ["A1", "C2"]] }), "impossible");
  /* nenhum corte isolado torna impossível (logo, mínimo de 2 cortes) */
  N.build(T34).E.forEach((e) => assert.notEqual(res({ ...T34, cut: [e] }), "impossible"));
  assert.equal(res({ rows: 4, cols: 3, removed: ["B3", "C2"], W: ["A1", "A3"], B: ["D1", "D3"] }), "impossible");
  /* assimetria: espelho com mínimos diferentes no tabuleiro sem A2 */
  const base = { rows: 3, cols: 4, removed: ["A2"] };
  assert.equal(res({ ...base, W: ["A1", "B1"], B: ["A4", "B3"] }), 16);
  assert.equal(res({ ...base, W: ["A4", "B4"], B: ["A1", "B2"] }), 12);
  /* restrições (casas proibidas a uma cor) */
  assert.equal(res({ ...T34, forbid: { W: ["B2", "B3"] } }), 10);
  assert.equal(res({ ...T34, forbid: { W: ["B2"], B: ["B3"] } }), 12);
  assert.equal(res({ ...T34, forbid: { W: ["A2", "A3", "B2", "B3"] } }), "impossible");
  assert.ok(N.check({ ...T34, forbid: { W: ["A1"] } }).length, "meta/início em casa proibida é rejeitado");
});

test("grafos abstratos 1+1 (7.6): caminho impossível; estrela, ciclo e triângulos com ponte possíveis", () => {
  const gr = (n, ed, W, B) => ({ graph: { nodes: Array.from({ length: n }, (_, i) => ({ id: "v" + (i + 1), x: 0, y: 0 })), edges: ed.map(([a, b]) => ["v" + a, "v" + b]) }, W, B });
  assert.equal(res(gr(5, [[1, 2], [2, 3], [3, 4], [4, 5]], ["v1"], ["v5"])), "impossible");
  assert.equal(res(gr(4, [[1, 2], [1, 3], [1, 4]], ["v2"], ["v3"])), 6);
  assert.equal(res(gr(5, [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]], ["v1"], ["v3"])), 5);
  assert.equal(res(gr(6, [[1, 2], [2, 3], [3, 1], [3, 4], [4, 5], [5, 6], [6, 4]], ["v1"], ["v6"])), 7);
});

test("consistência: o solver nunca devolve sequência que o validador rejeite (instâncias variadas)", () => {
  const casos = [CL, T34, { ...T34, removed: ["B2"] }, { rows: 3, cols: 4, W: ["A1", "A2", "A3"], B: ["C2", "C3", "C4"] }, { ...T34, forbid: { W: ["B2"], B: ["B3"] } }, { ...CL, W: ["A1"], B: ["C3"] }];
  for (const c of casos) { const r = N.solve(c); assert.equal(r.status, "ok"); assert.ok(N.play(c, r.moves).solved); assert.equal(r.moves.length, r.min); }
});

test("hosts da trilha: toda fase 'licao' tem atividade e todas as instâncias passam em check()", async () => {
  const j = vm.createContext({ console }); j.globalThis = j; vm.runInContext(await readFile("js/dados/jornada.js", "utf8"), j); vm.runInContext(await readFile("js/nucleo/jornada.js", "utf8"), j);
  const win = { Graphos: { guarini: N, jornada: null } }; const c2 = vm.createContext({ console, window: win }); c2.window = win; c2.globalThis = c2;
  vm.runInContext(await readFile("js/dados/licoes.js", "utf8").then((t) => t.replace("})(window.Graphos);", "})(window.Graphos);")), c2);
  const L = win.Graphos.licoes;
  for (const p of j.GraphosJornada.PHASES.filter((p) => p.page === "licao")) {
    assert.ok(L[p.id] && L[p.id].etapas.length, `fase ${p.id} sem atividade`);
    L[p.id].etapas.forEach((e, k) => {
      const cfg = typeof e.cfg === "function" ? null : e.cfg;
      if (cfg && (e.t === "jogar" || e.t === "julgar")) assert.deepEqual([...N.check(cfg)], [], `${p.id} etapa ${k + 1} instância inválida`);
    });
  }
  assert.deepEqual(Object.keys(L).filter((k) => !j.GraphosJornada.PHASES.some((p) => p.id === k)), []);
});
