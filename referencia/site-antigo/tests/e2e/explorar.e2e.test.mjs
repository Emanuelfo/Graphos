import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";
const fb = (p) => p.locator("#fb").innerText();

test("Explorar 1.1 Vértice: uma casa só não conclui; canto + centro (graus diferentes) conclui e grava", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("explorar.html?fase=3.1", { done: upTo("3.1") });
  assert.equal(await p.cta.isDisabled(), true);
  await p.tapCell("A1");
  assert.match(await fb(p), /grau/i);
  assert.equal(await p.cta.isDisabled(), true, "um único grau não basta para comparar");
  await p.tapCell("C3");
  assert.match(await fb(p), /graus diferentes/i);
  assert.equal(await p.cta.isEnabled(), true);
  assert.ok((await p.state()).done["3.1"], "fase 1.1 registrada");
  assert.deepEqual(p.errors, []);
});

test("Explorar 1.2 Aresta: resposta errada não conclui; A1 tem 2 arestas conclui", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("explorar.html?fase=3.2", { done: upTo("3.2") });
  await p.tapCell("B3");
  assert.match(await fb(p), /saem|sai/);
  await p.locator('[data-choose="8"]').click();
  await p.cta.click(); await p.waitForTimeout(250);
  assert.notEqual(await fb(p), "");
  assert.equal((await p.state()).done["3.2"], undefined, "resposta errada não conclui");
  await p.locator('[data-choose="2"]').click();
  await p.cta.click(); await p.waitForTimeout(300);
  assert.match(await fb(p), /Isso mesmo/);
  assert.ok((await p.state()).done["3.2"]);
  assert.deepEqual(p.errors, []);
});

test("Explorar 1.3 Adjacência: só conclui depois de testar um par adjacente E um não adjacente", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("explorar.html?fase=3.4", { done: upTo("3.4") });
  await p.tapCell("A1"); await p.tapCell("B3");           // salto em L: adjacentes
  assert.match(await fb(p), /s[ãa]o adjacentes/);
  assert.equal(await p.cta.isDisabled(), true, "falta o par não adjacente");
  await p.tapCell("A1"); await p.tapCell("A2");           // vizinhas no tabuleiro, mas não em L
  assert.match(await fb(p), /n[ãa]o s[ãa]o adjacentes/);
  assert.equal(await p.cta.isEnabled(), true);
  assert.ok((await p.state()).done["3.4"]);
  assert.deepEqual(p.errors, []);
});

test("Explorar 1.4 Caminho: salto ilegal é explicado; 3 arestas válidas concluem", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("explorar.html?fase=4.1", { done: upTo("4.1") });
  await p.tapCell("A1");
  await p.tapCell("A2");                                  // não é salto em L
  assert.match(await fb(p), /./);
  assert.equal(await p.cta.isDisabled(), true);
  assert.equal((await p.state()).done["4.1"], undefined);
  await p.tapCell("B3"); await p.tapCell("C1"); await p.tapCell("A2");   // A1→B3→C1→A2: 3 arestas
  assert.equal(await p.cta.isEnabled(), true);
  assert.ok((await p.state()).done["4.1"]);
  assert.deepEqual(p.errors, []);
});

test("Explorar 1.5 Distância: aposta errada revela a busca; aposta certa conclui; 'não existe' num par conectado é recusado", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("explorar.html?fase=4.4", { done: upTo("4.4") });
  assert.equal(await p.locator("#guess").count(), 0, "sem par escolhido não há pergunta");
  await p.tapCell("A1"); await p.tapCell("B3");           // distância real: 1
  await p.locator("#guess").fill("5");
  await p.cta.click(); await p.waitForTimeout(300);
  assert.equal((await p.state()).done["4.4"], undefined, "aposta errada não conclui");
  await p.locator("[data-check-none]").click(); await p.waitForTimeout(250);
  assert.equal((await p.state()).done["4.4"], undefined, "dizer que não existe caminho, havendo, não conclui");
  await p.locator("#guess").fill("1");
  await p.cta.click(); await p.waitForTimeout(300);
  assert.ok((await p.state()).done["4.4"], "aposta certa registra a fase 1.5");
  assert.deepEqual(p.errors, []);
});
