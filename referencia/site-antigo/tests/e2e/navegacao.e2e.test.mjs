import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";

test("Progresso: cancelar preserva os dados; confirmar apaga (diálogo próprio, sem confirm() nativo)", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("progresso.html", { done: upTo("4.5") });
  let nativo = false;
  p.on("dialog", (d) => { nativo = true; d.dismiss(); });
  const feitas = async () => Object.keys(((await p.state()) || {}).done || {}).length;
  const antes = await feitas();
  assert.ok(antes > 0);
  await p.getByText("Como o progresso funciona").click();            // a ação destrutiva fica recolhida
  await p.locator("#p-reset").click();
  const dlg = p.locator("dialog.g-dialog");
  await dlg.waitFor();
  await p.getByRole("button", { name: "Cancelar" }).click();
  assert.equal(await dlg.count(), 0);
  assert.equal(await feitas(), antes, "cancelar não altera o progresso");
  await p.locator("#p-reset").click();
  await p.keyboard.press("Escape");
  assert.equal(await dlg.count(), 0, "Esc também cancela");
  assert.equal(await feitas(), antes);
  await p.locator("#p-reset").click();
  await p.getByRole("button", { name: "Apagar progresso", exact: true }).click();
  await p.waitForTimeout(300);
  assert.equal(await feitas(), 0, "confirmar apaga");
  assert.equal(nativo, false, "nenhum confirm() nativo");
  assert.deepEqual(p.errors, []);
});

test("Menu Mais: abre em desktop e celular, expõe Sobre e animações, fecha com Esc", async (t) => {
  if (!app) return t.skip(SKIP);
  for (const width of [1280, 390]) {
    const p = await app.open("index.html", { done: upTo("3.4"), width, height: 800 });
    await p.locator("#more-open").click();
    const folha = p.locator("#mais");
    await folha.waitFor({ state: "visible" });
    assert.ok(await folha.getByRole("link", { name: /Sobre o Graphos/ }).isVisible(), `Sobre acessível em ${width}px`);
    assert.ok(await folha.locator("#sheet-motion").isVisible(), `Reduzir animações acessível em ${width}px`);
    await p.keyboard.press("Escape");
    assert.equal(await folha.isHidden(), true);
    assert.deepEqual(p.errors, []);
  }
});

test("Navegação: as quatro áreas são alcançáveis pela barra lateral (desktop) e pela barra inferior (celular)", async (t) => {
  if (!app) return t.skip(SKIP);
  const destinos = [["Laboratório", /lab\.html/], ["Progresso", /progresso\.html/], ["Pesquisa", /pesquisa\.html/], ["Aprender", /index\.html|\/$/]];
  for (const [width, seletor] of [[1280, "header.top .steps a"], [390, ".nav-bar a"]]) {
    for (const [nome, url] of destinos) {
      const p = await app.open("index.html", { done: upTo("3.4"), width, height: 800 });
      await Promise.all([p.waitForURL(url), p.locator(seletor, { hasText: new RegExp(nome, "i") }).first().click()]);
      assert.deepEqual(p.errors, [], `${nome} @${width}`);
    }
  }
});
