import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo, IDS } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";
const txt = async (loc) => (await loc.innerText()).replace(/\s+/g, " ").trim();
const nos = (p) => p.evaluate(() => [...document.querySelectorAll(".node")].map((n) => ({ id: n.dataset.id, st: (n.className.match(/is-(done|available|locked)/) || [])[1] })));

test("Trilha: as 54 fases aparecem em sequência contínua, seções em ordem, sem saltos (desktop e celular)", async (t) => {
  if (!app) return t.skip(SKIP);
  for (const [width, height] of [[1280, 860], [390, 844]]) {
    const p = await app.open("index.html", { width, height });
    const lista = (await nos(p)).map((n) => n.id);
    assert.deepEqual(lista, IDS, `ordem dos nós @${width}`);
    // dentro de cada seção, n.1, n.2, … sem buracos; seções 1..8 em ordem
    const porMundo = {};
    lista.forEach((id) => (porMundo[id.split(".")[0]] ??= []).push(+id.split(".")[1]));
    assert.deepEqual(Object.keys(porMundo), ["1", "2", "3", "4", "5", "6", "7", "8"]);
    for (const [m, fs] of Object.entries(porMundo)) assert.deepEqual(fs, fs.map((_, i) => i + 1), `seção ${m} sem saltos`);
    assert.deepEqual(p.errors, []);
  }
});

test("Trilha: em qualquer ponto do percurso há exatamente UMA fase disponível — a seguinte; antes todas concluídas, depois todas bloqueadas", async (t) => {
  if (!app) return t.skip(SKIP);
  for (let i = 0; i < IDS.length; i++) {
    const p = await app.open("index.html", { done: IDS.slice(0, i) });
    const estado = await nos(p);
    estado.forEach((n, k) => assert.equal(n.st, k < i ? "done" : k === i ? "available" : "locked", `com ${i} fases concluídas, a fase ${n.id} deveria estar ${k < i ? "concluída" : k === i ? "disponível" : "bloqueada"}`));
    assert.deepEqual(p.errors, []);
  }
});

test("Trilha (celular): o mesmo percurso nos pontos de passagem entre mundos", async (t) => {
  if (!app) return t.skip(SKIP);
  for (const i of [0, 4, 5, 9, 10, 14, 15, 24, 25, 31, 39, 46, 53]) {         // inclui as fronteiras entre as 8 seções
    const p = await app.open("index.html", { done: IDS.slice(0, i), width: 390, height: 844 });
    const disp = (await nos(p)).filter((n) => n.st === "available").map((n) => n.id);
    assert.deepEqual(disp, [IDS[i]], `@390 com ${i} concluídas`);
    assert.match(await txt(p.locator("#j-go")), new RegExp(IDS[i].replace(".", "\\.")), "a faixa 'continuar' aponta a fase seguinte");
  }
});

test("Passagem entre seções: concluir a distância (4.4, Explorar) libera o Sem caminho (4.5) e só então a Peças (4.6)", async (t) => {
  if (!app) return t.skip(SKIP);
  const ex = await app.open("explorar.html?fase=4.4", { done: upTo("4.4") });
  await ex.tapCell("A1"); await ex.tapCell("B3");
  await ex.locator("#guess").fill("1");
  await ex.cta.click(); await ex.waitForTimeout(300);
  assert.ok((await ex.state()).done["4.4"]);
  const cam = await app.open("caminhos.html?fase=4.5", { done: upTo("4.5") });
  assert.equal(await cam.evaluate(() => document.body.classList.contains("solve")), true, "Caminhos abre direto após a 4.4");
  const pecas = await app.open("pecas.html", { done: upTo("4.5") });
  assert.match(await txt(pecas.locator("main")), /Fase bloqueada/, "Peças continua bloqueada até concluir a 4.5");
  assert.match(await txt(pecas.locator("main")), /4\.5/, "e diz que falta a 4.5");
});

test("Dependências reais: a Troca (6.4) só abre após a 6.3 e a Combinatória (8.3) só após a 8.2", async (t) => {
  if (!app) return t.skip(SKIP);
  const antes = (id) => IDS.slice(0, IDS.indexOf(id));
  const semTres = await app.open("troca.html?fase=6.4", { done: antes("6.3") });
  assert.match(await txt(semTres.locator("main")), /Fase bloqueada/);
  assert.match(await txt(semTres.locator("main")), /6\.3/);
  const com = await app.open("troca.html?fase=6.4", { done: antes("6.4") });
  assert.equal(await com.evaluate(() => document.body.classList.contains("solve")), true);
  const semDois = await app.open("combinatoria.html", { done: antes("8.2") });
  assert.match(await txt(semDois.locator("main")), /Fase bloqueada/);
  assert.match(await txt(semDois.locator("main")), /8\.2/);
  const comDois = await app.open("combinatoria.html", { done: antes("8.3") });
  assert.equal(await comDois.evaluate(() => document.body.classList.contains("solve")), true);
  assert.deepEqual([...semTres.errors, ...com.errors, ...semDois.errors, ...comDois.errors], []);
});

test("Progresso salvo no formato antigo (v1) é migrado até a v3 sem perder nada, com cópia do original", async (t) => {
  if (!app) return t.skip(SKIP);
  // Estado real da v1: 1.1–1.4 e a Peças (antiga 1.5) concluídas, bônus da Vila, uma conquista, revisões.
  const v1 = JSON.stringify({ v: 1, prog: {}, bonus: { vila: true }, ach: { "primeiro-passo": 5 }, reviews: { "1.5": 3 }, legacy: false,
    done: Object.fromEntries(["1.1", "1.2", "1.3", "1.4", "1.5"].map((k) => [k, { at: 1000, legacy: false }])) });
  const p = await app.open("index.html", { raw: v1 });
  const salvo = await p.evaluate(() => JSON.parse(localStorage.getItem("graphos.jornada")));
  assert.equal(salvo.v, 3, "regravado no formato novo");
  assert.deepEqual(Object.keys(salvo.done).sort(), ["3.1", "3.2", "3.4", "4.1", "4.6"], "as fases foram reposicionadas; nada se perdeu");
  assert.equal(salvo.ach["primeiro-passo"], 5, "conquista preservada");
  assert.equal(salvo.reviews["4.6"], 3, "revisões acompanham a fase");
  assert.equal(salvo.bonus.vila, true, "bônus já ganho preservado");
  assert.equal(await p.evaluate(() => localStorage.getItem("graphos.jornada.v1")), v1, "cópia byte a byte do progresso original");
  const estado = Object.fromEntries((await nos(p)).map((n) => [n.id, n.st]));
  assert.equal(estado["4.6"], "done"); assert.equal(estado["1.1"], "available"); assert.equal(estado["1.2"], "locked");
  // recarregar não altera nada
  await p.reload(); await p.waitForTimeout(400);
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem("graphos.jornada"))), salvo);
  assert.deepEqual(p.errors, []);
});

test("Progresso salvo na v2 (18 fases) é migrado para a trilha expandida, preservando fases, XP e revisões", async (t) => {
  if (!app) return t.skip(SKIP);
  const old = ["1.1", "1.2", "1.3", "1.4", "1.5", "2.1", "2.2", "2.3"];
  const v2 = JSON.stringify({ v: 2, prog: {}, keep: {}, bonus: { vila: true, labirinto: true }, ach: { "mundo-vila": 7 }, reviews: { "2.2": 2 }, legacy: false,
    done: Object.fromEntries(old.map((k) => [k, { at: 1000, legacy: false }])) });
  const p = await app.open("progresso.html", { raw: v2 });
  const salvo = await p.evaluate(() => JSON.parse(localStorage.getItem("graphos.jornada")));
  assert.equal(salvo.v, 3);
  assert.deepEqual(Object.keys(salvo.done).sort(), ["3.1", "3.2", "3.4", "4.1", "4.3", "4.4", "4.5", "4.6"]);
  assert.equal(salvo.reviews["4.3"], 2);
  assert.equal(salvo.ach["mundo-vila"], 7, "conquista antiga intacta");
  assert.equal(await p.evaluate(() => localStorage.getItem("graphos.jornada.v2")), v2, "cópia do original");
  assert.match(await txt(p.locator("main")), /8\/54 fases conclu/);
  assert.deepEqual(p.errors, []);
});
