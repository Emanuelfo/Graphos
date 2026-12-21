import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";

test("Caminhos: chegar ao destino libera, avança de nível e grava a evidência", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("caminhos.html", { done: upTo("4.3") });
  assert.equal(await p.cta.isDisabled(), true);
  await p.tapCell("B3");                                   // A1 → B3 é 1 salto: o mínimo
  await p.waitForTimeout(400);
  assert.match(await p.locator("#fb").innerText(), /1 salto, o m[íi]nimo/);
  assert.equal(await p.cta.isEnabled(), true);
  assert.match(await p.cta.innerText(), /pr[óo]ximo desafio/i);
  await p.cta.click(); await p.waitForTimeout(300);
  assert.match(await p.locator("#ctask").innerText(), /Em poucos saltos/);
  assert.equal(await p.cta.isDisabled(), true, "o nível seguinte recomeça bloqueado");
  assert.deepEqual(p.errors, []);
});

test("Hipóteses: previsão errada pede nova tentativa; certa conclui e registra 4.2", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("laboratorio.html", { done: upTo("8.2") });
  assert.equal(await p.cta.isDisabled(), true, "sem previsão não há o que testar");
  await p.fill("#pred", "3"); await p.waitForTimeout(150);
  assert.equal(await p.cta.isEnabled(), true);
  await p.cta.click(); await p.waitForTimeout(400);
  assert.match(await p.locator("#fb").innerText(), /Voc[êe] previu 3/);
  assert.match(await p.cta.innerText(), /testar de novo/i);
  assert.equal((await p.state()).done["8.2"], undefined);
  await p.fill("#pred", "4"); await p.waitForTimeout(150);
  await p.cta.click(); await p.waitForTimeout(400);
  assert.match(await p.locator("#fb").innerText(), /Previs[ãa]o confirmada/);
  assert.match(await p.cta.innerText(), /concluir/i);
  assert.ok((await p.state()).done["8.2"]);
  assert.deepEqual(p.errors, []);
});
