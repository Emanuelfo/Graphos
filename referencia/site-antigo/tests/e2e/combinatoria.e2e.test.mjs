import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";

test("Combinatória: com progresso totalmente vazio a fase aparece bloqueada, sem casca de resolução", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("combinatoria.html");
  assert.equal(await p.cta.count(), 0);
  assert.match(await p.locator("main").innerText(), /Fase bloqueada/i);
  assert.deepEqual(p.errors, []);
});

test("Combinatória: montar, contar, enumerar (960) e registrar a fase 4.3 a partir do estado limpo", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("combinatoria.html", { done: upTo("8.3") });      // só os pré-requisitos
  assert.equal((await p.state()).done["8.3"], undefined, "começa sem a fase 4.3");
  assert.equal(await p.cta.isDisabled(), true, "sem disposição completa o botão fica bloqueado");

  await p.locator("#random").click(); await p.waitForTimeout(300);
  assert.equal(await p.cta.isEnabled(), true);
  assert.match(await p.cta.innerText(), /contar/i);
  assert.equal((await p.state()).done["8.3"], undefined);

  await p.cta.click(); await p.waitForTimeout(300);                          // etapa 2: contar e conferir
  assert.match(await p.cta.innerText(), /enumerar/i);
  assert.match(await p.locator(".panel-late").innerText(), /5\s?040/);
  assert.match(await p.locator(".panel-late").innerText(), /960/);
  await p.cta.click();
  await p.locator("#enum-out .fb").waitFor({ timeout: 15000 });
  assert.match(await p.locator("#enum-out .fb").innerText(), /960/);
  assert.match(await p.cta.innerText(), /concluir/i);
  assert.ok((await p.state()).done["8.3"], "evidência registrada: fase 4.3 concluída");

  await Promise.all([p.waitForURL(/index\.html|\/$/), p.cta.click()]);
  assert.deepEqual(p.errors, []);
});
