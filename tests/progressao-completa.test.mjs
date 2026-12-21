import test from "node:test";
import assert from "node:assert/strict";
import { abrir, FASES, IDS, skip, espera } from "./helpers/app.mjs";
import { jogarLicao, no, jogarTroca, solucaoMinima, caminhoCavalo } from "./helpers/robos.mjs";

/* Progressão completa: as 54 fases em sequência, cada uma aberta pela sua página com o progresso salvo pela anterior
   (o estado passa de uma página para a outra pelo localStorage, como no navegador). Confere, a cada fase: abre desbloqueada,
   tem objetivo, é resolvida pela interface, conclui, grava e libera a seguinte. No fim: 4.300 XP, 8 seções, todas as conquistas. */
const mov = solucaoMinima();
const lacos = { // fases que não são lições: gesto de jogador que cumpre o critério
  async "3.1"(p) { p.tap("A1"); p.tap("C3"); },
  async "3.2"(p) { p.tap("B3"); p.click('[data-choose="8"]'); p.click("#sv-cta"); await espera(200); p.click('[data-choose="2"]'); p.click("#sv-cta"); await espera(250); },
  async "3.4"(p) { p.tap("A1"); p.tap("B3"); p.tap("A1"); p.tap("A2"); },
  async "4.1"(p) { for (const c of ["A1", "B3", "C1", "A2"]) p.tap(c); },
  async "4.3"(p) { // nível 1 (1 salto) e depois o nível 2 (A1→A3, distância ≥ 2)
    p.tap("B3"); await espera(300); p.click("#sv-cta"); await espera(300);
    for (const c of caminhoCavalo(5, 5, "A1", "A3").slice(1)) p.tap(c);
    await espera(300);
  },
  async "4.4"(p) { p.tap("A1"); p.tap("B3"); p.fill("#guess", "1"); p.click("#sv-cta"); await espera(300); },
  async "4.5"(p) { p.click("#reach"); await espera(200); },
  async "4.6"(p) {
    p.tap("A1"); p.click('#peca [data-peca="queen"]'); p.tap("A1"); p.click("[data-check-graus]"); await espera(250); p.click("#sv-cta"); await espera(250);
    p.click('#peca [data-peca="rook"]'); p.tap("A1"); p.tap("A5"); p.click("[data-check-caminho]"); await espera(350);
  },
  async "4.7"(p) { p.fill("#guess", "3"); p.click("[data-conferir]"); await espera(250); },
  async "4.8"(p) { p.toque(no(p, "B3")); await espera(250); },
  async "4.9"(p) { for (const c of ["A1", "A3", "B2", "C1"]) p.toque(no(p, c)); p.click("[data-conferir]"); await espera(250); },
  async "6.4"(p) { await jogarTroca(p, mov); },
  async "6.7"(p) { await jogarTroca(p, mov); },
  async "7.7"(p) { p.click('[data-preset="iso"]'); p.click("[data-run]"); await espera(450); },
  async "8.1"(p) { p.fill("#pred", "3"); await espera(150); p.click("#sv-cta"); await espera(350); },
  async "8.2"(p) { p.fill("#pred", "3"); await espera(150); p.click("#sv-cta"); await espera(350); p.fill("#pred", "4"); await espera(150); p.click("#sv-cta"); await espera(350); },
  async "8.3"(p) {
    p.click("#random"); await espera(250); p.click("#sv-cta"); await espera(250); p.click("#sv-cta");
    for (let k = 0; k < 150 && !p.existe("#enum-out .fb"); k++) await espera(100);
  },
  async "8.5"(p) { p.click("[data-run]"); await espera(450); },
};

test("progressão completa: as 54 fases jogáveis do início ao fim, na ordem, com desbloqueio e persistência", { skip, timeout: 240000 }, async () => {
  let raw = null, xpAntes = 0;
  const erros = [];
  for (let k = 0; k < FASES.length; k++) {
    const { id, page } = FASES[k];
    const arq = page === "licao" ? "licao" : page;
    const p = await abrir(`paginas/fases/${arq}.html?fase=${id}`, { raw });
    const J = p.w.Graphos.jornada;
    assert.equal(J.status(id), "available", `fase ${id} deveria estar liberada ao chegar nela`);
    assert.equal(J.isDone(id), false);
    assert.equal(p.existe(".gate"), false, `fase ${id}: a página abriu como bloqueada`);
    if (page === "licao") jogarLicao(p, id); else await lacos[id](p);
    const s = p.state();
    assert.ok(s && s.done[id], `fase ${id} (${page}) não concluiu pela interface: ${p.fb().slice(0, 140)}`);
    assert.ok(J.summary().xp > xpAntes, `fase ${id} deveria conceder XP`);
    xpAntes = J.summary().xp;
    const prox = IDS[k + 1];
    if (prox) assert.equal(J.status(prox), "available", `fase ${prox} deveria ter sido liberada por ${id}`);
    raw = p.w.localStorage.getItem("graphos.jornada");
    erros.push(...p.errors.map((e) => `${id}: ${e}`));
    p.w.close();
  }
  assert.deepEqual(erros, []);
  // Estado final conferido pela trilha (index.html) com o progresso gravado
  const t = await abrir("index.html", { raw });
  const r = t.w.Graphos.jornada.summary();
  assert.equal(r.done, 54);
  assert.equal(r.xp, r.xpMax);
  assert.equal(r.worldsDone, 8);
  assert.equal(r.ach, r.achTotal);
  assert.equal(t.contar(".no--concluido"), 54);
  assert.equal(t.contar(".no--proximo"), 0);
  assert.match(t.texto("#trilha-progresso"), /^54 de 54 fases/);
  assert.deepEqual(t.errors, []);
});

test("gate: abrir a fase 8.3 sem concluir as anteriores mostra o bloqueio e não grava nada", { skip }, async () => {
  const p = await abrir("paginas/fases/combinatoria.html?fase=8.3");
  assert.match(p.texto("main"), /Fase bloqueada/i);
  assert.equal(p.existe("#sv-cta"), false);
  assert.equal(p.state(), null);
});

test("persistência: concluir uma fase, recarregar a página e reabrir mantém o progresso", { skip }, async () => {
  const p = await abrir("paginas/fases/explorar.html?fase=3.1", { done: IDS.slice(0, IDS.indexOf("3.1")) });
  p.tap("A1"); p.tap("C3");
  assert.ok(p.state().done["3.1"]);
  const raw = p.w.localStorage.getItem("graphos.jornada");
  const q = await abrir("paginas/fases/explorar.html?fase=3.2", { raw });
  assert.equal(q.w.Graphos.jornada.isDone("3.1"), true);
  assert.equal(q.w.Graphos.jornada.status("3.2"), "available");
  const t = await abrir("index.html", { raw });
  assert.ok(t.q('.no[data-id="3.1"]').classList.contains("no--concluido"));
  assert.ok(t.q('.no[data-id="3.2"]').classList.contains("no--proximo"));
});
