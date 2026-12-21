import test from "node:test";
import assert from "node:assert/strict";
import { abrir, upTo, FASES, IDS, skip } from "./helpers/app.mjs";
import { jogarLicao } from "./helpers/robos.mjs";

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
