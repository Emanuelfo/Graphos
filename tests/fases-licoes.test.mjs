import test from "node:test";
import assert from "node:assert/strict";
import { abrir, upTo, FASES, IDS, skip } from "./helpers/app.mjs";
import { jogarLicao, etapa } from "./helpers/robos.mjs";

/* Robô das lições guiadas: resolve cada etapa das 36 fases "licao" pela interface (cliques, campos, seleções), recusa
   respostas erradas quando existem e confere a conclusão, o registro no progresso e o desbloqueio da fase seguinte.
   Roteiro portado de qa/licoes-check.py do site antigo (Playwright) para o DOM simulado. */
const LICOES = FASES.filter((f) => f.page === "licao").map((f) => f.id);

for (const id of LICOES) {
  test(`Lição ${id}: todas as etapas jogáveis pela interface, conclusão registrada e próxima fase liberada`, { skip }, async () => {
    const p = await abrir(`paginas/fases/licao.html?fase=${id}`, { done: upTo(id) });
    jogarLicao(p, id);
    assert.equal(p.w.Graphos.jornada.isDone(id), true, "fase não concluída na jornada");
    const nx = IDS[IDS.indexOf(id) + 1];
    if (nx) assert.equal(p.w.Graphos.jornada.status(nx), "available", "a próxima fase não foi liberada");
    assert.deepEqual(p.errors, []);
  });
}

test("Lição bloqueada: sem concluir as anteriores a atividade não abre e não grava", { skip }, async () => {
  const p = await abrir("paginas/fases/licao.html?fase=5.3", { done: upTo("5.1") });
  assert.match(p.texto("main"), /Fase bloqueada/i);
  assert.equal(p.existe("#lic-next"), false);
  assert.equal(p.state().done["5.3"], undefined);
});

/* 1.1 tem 4 questões: 3 acertos (75%) aprovam, 2 (50%) reprovam. */
function jogarErrando(p, erros) {
  const T = p.w.Graphos.licaoTest;
  let q = 0;
  for (let k = 0; k < T.E.length; k++) {
    const graded = !["explica", "texto"].includes(T.E[k].t);
    etapa(p, "1.1", graded && q++ < erros);
    if (T.score[k] === false) assert.match(p.fb(), /Não foi dessa vez/);
    p.click("#lic-next");
  }
}
test("aprovação: 75% conclui e paga uma única vez", { skip }, async () => {
  const p = await abrir("paginas/fases/licao.html?fase=1.1");
  jogarErrando(p, 1);
  assert.equal(p.w.Graphos.jornada.isDone("1.1"), true);
  assert.equal(p.w.Graphos.carteira.saldo(), 10);
  const storage = { "graphos.carteira": p.w.localStorage.getItem("graphos.carteira") };
  const de = await abrir("paginas/fases/licao.html?fase=1.1", { raw: p.w.localStorage.getItem("graphos.jornada"), storage });
  jogarErrando(de, 0);
  assert.equal(de.w.Graphos.carteira.saldo(), 10);
});
test("reprovação: 50% não conclui, não paga, não reinicia sozinha e permite refazer", { skip }, async () => {
  const p = await abrir("paginas/fases/licao.html?fase=1.1");
  jogarErrando(p, 2);
  assert.equal(p.w.Graphos.jornada.isDone("1.1"), false);
  assert.equal(p.w.Graphos.carteira.saldo(), 0);
  assert.equal(p.texto(".pl-pct"), "50%");
  p.click("#lic-retry");
  assert.equal(p.w.Graphos.licaoTest.i, 0);
  assert.equal(p.q("#lic-prog").getAttribute("aria-valuenow"), "0");
  jogarErrando(p, 0);
  assert.equal(p.w.Graphos.jornada.isDone("1.1"), true);
  assert.deepEqual(p.errors, []);
});
