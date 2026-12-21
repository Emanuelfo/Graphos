import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";
const no = (p, id) => p.locator(`svg.v g.cell[data-id="${id}"]`);

test("Redes 5.1 (transporte): resposta errada não libera; certa libera e grava", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("redes.html", { done: upTo("4.7") });
  assert.equal(await p.cta.isDisabled(), true);
  await p.fill("#guess", "1");
  await p.locator("[data-conferir]").click();
  assert.match(await p.locator("#fb").innerText(), /n[ãa]o 1/);
  assert.equal(await p.cta.isDisabled(), true);
  assert.equal((await p.state()).done["4.7"], undefined);
  await p.fill("#guess", "3");
  await p.locator("[data-conferir]").click();
  await p.waitForTimeout(300);
  assert.equal(await p.cta.isEnabled(), true);
  assert.match(await p.cta.innerText(), /pr[óo]xima rede/i);
  assert.ok((await p.state()).done["4.7"]);
  await p.cta.click();
  await p.waitForTimeout(300);
  assert.match(await p.locator("#ctask").innerText(), /computadores/i, "avançou para a rede 2");
  assert.deepEqual(p.errors, []);
});

test("Redes 5.2 (computadores): dispositivo comum não conclui; ponto de articulação conclui", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("redes.html", { done: upTo("4.8") });
  assert.match(await p.locator("#ctask").innerText(), /computadores/i);
  assert.equal(await p.cta.isDisabled(), true);
  await no(p, "A1").click();                       // Notebook: folha, não separa a rede
  await p.waitForTimeout(250);
  assert.match(await p.locator("#fb").innerText(), /n[ãa]o [ée] ponto de articula/i);
  assert.equal(await p.cta.isDisabled(), true);
  assert.equal((await p.state()).done["4.8"], undefined);
  await no(p, "B3").click();                       // Roteador da ponte
  await p.waitForTimeout(300);
  assert.match(await p.locator("#fb").innerText(), /ponto de articula/i);
  assert.equal(await p.cta.isEnabled(), true);
  assert.ok((await p.state()).done["4.8"]);
  assert.deepEqual(p.errors, []);
});

test("Redes 5.3 (social): ligação inexistente, trajeto ruim, trajeto bom, conclusão e saída", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("redes.html", { done: upTo("4.9") });
  assert.match(await p.locator("#ctask").innerText(), /Ana/);
  // ligação que não existe: Ana → Dudu
  await no(p, "A1").click(); await no(p, "C1").click();
  assert.match(await p.locator("#fb").innerText(), /n[ãa]o existe liga/i);
  // trajeto válido porém ruim: Ana → Bia → Eva → Caio → Dudu (soma 10)
  for (const id of ["A3", "C3", "B2", "C1"]) await no(p, id).click();
  await p.locator("[data-conferir]").click();
  await p.waitForTimeout(250);
  assert.match(await p.locator("#fb").innerText(), /soma <?b?>?10|soma\s*10/i);
  assert.equal(await p.cta.isDisabled(), true);
  assert.equal((await p.state()).done["4.9"], undefined);
  // recomeça e faz o de menor soma: Ana → Bia → Caio → Dudu (soma 7)
  await p.getByRole("button", { name: /limpar trajeto/i }).click();
  for (const id of ["A1", "A3", "B2", "C1"]) await no(p, id).click();
  await p.locator("[data-conferir]").click();
  await p.waitForTimeout(300);
  assert.equal(await p.cta.isEnabled(), true);
  assert.match(await p.cta.innerText(), /concluir/i);
  assert.match(await p.locator("#fb").innerText(), /menor soma/i);
  assert.ok((await p.state()).done["4.9"]);
  await Promise.all([p.waitForURL(/index\.html|\/$/), p.cta.click()]);
  assert.deepEqual(p.errors, []);
});
