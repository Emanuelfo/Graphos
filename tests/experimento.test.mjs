import test from "node:test";
import assert from "node:assert/strict";
import { abrir, skip, espera } from "./helpers/app.mjs";

const URL_ = "paginas/experimento-guarini.html";
const salvo = (a) => JSON.parse(a.w.localStorage.getItem("graphos.projeto"));
const acao = (a, nome, v) => a.click(`[data-a="${nome}"]${v === undefined ? "" : `[data-v="${v}"]`}`);
const casa = (a, id) => a.tap(id, "#tab");

test("Experimento: fluxo completo das seis etapas, com retomada", { skip }, async () => {
  const a = await abrir(URL_);
  await espera(20);
  acao(a, "abrir");
  assert.equal(a.q('[data-a="etapa"][data-v="2"]').disabled, true);
  acao(a, "ferramenta", "W"); casa(a, "A1"); casa(a, "A3");
  assert.equal(acao(a, "concluir"), false, "sem cavalos pretos não avança");
  acao(a, "ferramenta", "B"); casa(a, "C1"); casa(a, "C3");
  acao(a, "concluir");
  casa(a, "A1"); casa(a, "A3"); acao(a, "concluir");
  casa(a, "A1"); casa(a, "A2");
  assert.equal(salvo(a).exp.arestas.length, 0, "aresta fora da regra é recusada");
  for (const [x, y] of [["A1", "B3"], ["A1", "C2"], ["A3", "B1"]]) { casa(a, x); casa(a, y); }
  acao(a, "completar"); acao(a, "concluir");
  acao(a, "layout", "circulo");
  a.fill('[data-c="palpite"]', 2); acao(a, "concluir");
  a.fill('[data-c="origin"]', "A1"); a.fill('[data-c="dest"]', "C3");
  assert.match(a.texto(".xp-leitura"), /Distância 4/);
  acao(a, "concluir");
  acao(a, "resolver"); await espera(150);
  assert.equal(salvo(a).solution.moves.length, 16);
  acao(a, "ir", 1);
  assert.match(a.texto(".xp-leitura"), /Movimento 1 de 16/);
  assert.equal(a.state(), null, "não toca no progresso da trilha");
  assert.deepEqual(a.errors, []);

  const b = await abrir(URL_, { storage: { "graphos.projeto": JSON.stringify(salvo(a)) } });
  await espera(20);
  assert.match(b.texto("h1"), /Solução/);
  acao(b, "etapa", 2); acao(b, "regra", "king");
  assert.equal(salvo(b).exp.liberada, 2, "mudar a regra reabre as etapas seguintes");
  assert.equal(salvo(b).solution, null);
  assert.deepEqual(salvo(b).pieces.W, ["A1", "A3"]);
  await a.fim(); await b.fim();
});

test("Experimento: peça deslizante não atravessa outra, e impossibilidade é provada", { skip }, async () => {
  const a = await abrir(URL_);
  const X = a.w.Graphos.experimento, p = X.novo();
  p.structure = { rows: 2, cols: 3, active: ["A1", "A2", "A3"] };
  p.rule = { type: "rook" };
  p.pieces = { W: ["A1"], B: ["A3"] };
  assert.equal(X.resolver(p).status, "impossible");
  p.rule = { type: "salto", a: 2, b: 0 };
  assert.equal(a.w.Graphos.graph.of(p).E.length, 1);
  await a.fim();
});

test("Experimento: abre com apresentação, em tela própria, como os outros do Laboratório", { skip }, async () => {
  const a = await abrir(URL_);
  await espera(20);
  assert.ok(a.w.document.body.classList.contains("lab-tela"));
  assert.ok(a.q("dialog.guia-intro[open]"));
  assert.equal(a.q(".guia-intro .ex-voltar").getAttribute("href"), "laboratorio.html");
  assert.match(a.texto(".guia-intro"), /6 etapas/);
  assert.equal(a.q(".guia-ok").textContent, "Começar experimento");
  acao(a, "abrir");
  assert.equal(a.q("dialog.guia-intro[open]"), null);
  assert.match(a.texto(".xp-passo"), /Etapa 1 de 6/);
  assert.deepEqual(a.errors, []);
  await a.fim();
});
