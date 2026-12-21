import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";

test("Peças: etapa 1 (graus) e etapa 2 (caminhos) concluem e gravam o progresso", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("pecas.html", { done: upTo("4.6") });
  assert.equal(await p.cta.isDisabled(), true, "o botão começa bloqueado");

  // Etapa 1: mesma casa, duas peças diferentes → graus diferentes
  await p.tapCell("A1");
  await p.locator('#peca [data-peca="queen"]').click();
  await p.tapCell("A1");
  await p.locator("[data-check-graus]").click();
  await p.waitForTimeout(300);
  assert.match(await p.locator("#fb").innerText(), /grau/i);
  assert.equal(await p.cta.isEnabled(), true);
  assert.match(await p.cta.innerText(), /pr[óo]xima etapa/i);
  assert.equal((await p.state()).done["4.6"] === undefined, true, "a fase só conclui com as duas etapas");

  // Etapa 2: caminho entre duas casas
  await p.cta.click();
  await p.waitForTimeout(300);
  assert.equal(await p.cta.isDisabled(), true, "etapa 2 começa bloqueada");
  await p.locator('#peca [data-peca="rook"]').click();
  await p.tapCell("A1");
  await p.tapCell("A5");
  await p.locator("[data-check-caminho]").click();
  await p.waitForTimeout(400);
  assert.equal(await p.cta.isEnabled(), true);
  assert.match(await p.cta.innerText(), /concluir/i);
  assert.ok((await p.state()).done["4.6"], "fase 2.1 registrada como concluída");
  assert.deepEqual(p.errors, []);
});
