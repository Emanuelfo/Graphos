import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";
const txt = async (loc) => (await loc.innerText()).replace(/\s+/g, " ").trim();
/* Simula localStorage indisponível (navegação privada restritiva, cookies bloqueados). */
const SEM_ARMAZENAMENTO = `(() => { const f = () => { throw new DOMException("bloqueado", "SecurityError"); };
  Storage.prototype.getItem = f; Storage.prototype.setItem = f; Storage.prototype.removeItem = f; })()`;
const noTrilha = (p, id) => p.locator(`.node[data-id="${id}"] .node-dot`);   // o círculo é o alvo de toque

test("Armazenamento indisponível: trilha e Progresso avisam, e a atividade continua funcionando na aba", async (t) => {
  if (!app) return t.skip(SKIP);
  const trilha = await app.open("index.html", { init: SEM_ARMAZENAMENTO });
  assert.match(await txt(trilha.locator("#storage-note")), /Armazenamento indispon[íi]vel/);
  assert.ok(await trilha.locator('.node[data-id="1.1"]').count(), "a trilha renderiza mesmo sem armazenamento");
  assert.deepEqual(trilha.errors, []);

  const prog = await app.open("progresso.html", { init: SEM_ARMAZENAMENTO });
  assert.equal(await prog.locator("#storage-top").isVisible(), true, "o aviso aparece no topo, sem abrir nenhum bloco");
  assert.match(await txt(prog.locator("#storage-top")), /s[óo] nesta aba/);
  assert.deepEqual(prog.errors, []);

  const ex = await app.open("licao.html?fase=1.1", { init: SEM_ARMAZENAMENTO });
  await ex.locator(".lic-opts .choice").first().click();
  assert.equal(await ex.locator("#lic-next").isEnabled(), true, "o desafio conclui em memória");
  assert.deepEqual(ex.errors, []);
});

test("Armazenamento disponível: nenhum aviso é exibido (sem falso alarme)", async (t) => {
  if (!app) return t.skip(SKIP);
  const trilha = await app.open("index.html", { done: upTo("3.4") });
  assert.equal(await txt(trilha.locator("#storage-note")), "");
  const prog = await app.open("progresso.html", { done: upTo("3.4") });
  assert.equal(await prog.locator("#storage-top").isHidden(), true);
  assert.deepEqual([...trilha.errors, ...prog.errors], []);
});

test("Estado vazio: Progresso sem dados mostra 0, conquistas bloqueadas, histórico vazio e a primeira ação", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("progresso.html");
  const tudo = await txt(p.locator("main"));
  assert.match(tudo, /0 XP de 4300/); assert.match(tudo, /0\/54 fases conclu/); assert.match(tudo, /0\/16 conquistas/);
  assert.match(tudo, /1\.1 Conhecendo os grafos/);
  assert.equal(await p.locator(".ach.got").count(), 0, "nenhuma conquista inventada");
  assert.match(tudo, /Nenhuma fase conclu[íi]da ainda/);
  await Promise.all([p.waitForURL(/licao\.html/), p.locator(".p-next .btn").click()]);
  assert.deepEqual(p.errors, []);
});

test("Bloqueio: fase bloqueada na trilha explica o motivo e não oferece início; desbloqueia ao concluir a anterior", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("index.html");
  await noTrilha(p, "1.2").click(); await p.waitForTimeout(300);
  const painel = await txt(p.locator(".j-panel"));
  assert.match(painel, /Bloquead|bloquead/);
  assert.match(painel, /1\.1/, "cita o que falta concluir");
  assert.equal(await p.locator('.j-panel a[href*="explorar.html?fase=3.2"]').count(), 0, "não há link para iniciar a fase bloqueada");
  const livre = await app.open("index.html", { done: ["1.1"] });
  await noTrilha(livre, "1.2").click(); await livre.waitForTimeout(300);
  assert.equal(await livre.locator('.j-panel a[href*="fase=1.2"]').count() > 0, true, "com 1.1 concluída a 1.2 pode ser iniciada");
  assert.deepEqual([...p.errors, ...livre.errors], []);
});

test("Recurso opcional ausente: sem gsap as páginas continuam legíveis e funcionais", async (t) => {
  if (!app) return t.skip(SKIP);
  const bloqueio = ["**/gsap.min.js", "**/ScrollTrigger.min.js"];
  for (const url of ["sobre.html", "index.html"]) {
    const p = await app.open(url, { block: bloqueio, done: upTo("3.4") });
    assert.ok(await p.getByRole("heading", { level: 1 }).count() >= 1, `${url}: há um título principal acessível`);
    if (url === "sobre.html") assert.equal(await p.locator("h1").first().isVisible(), true, "sobre.html: título visível");
    const ocultas = await p.evaluate(() => [...document.querySelectorAll("section")].filter((s) => getComputedStyle(s).opacity === "0" || getComputedStyle(s).visibility === "hidden").length);
    assert.equal(ocultas, 0, `${url}: nenhuma seção fica invisível sem a animação`);
    assert.deepEqual(p.errors, [], `${url}: sem erro de JavaScript`);
  }
  const ex = await app.open("explorar.html?fase=3.1", { block: bloqueio, done: upTo("3.1") });
  await ex.tapCell("A1"); await ex.tapCell("C3");
  assert.equal(await ex.cta.isEnabled(), true, "o desafio funciona sem gsap");
});

test("Carregamento: a análise da Troca mostra 'Calculando…' enquanto processa e depois o resultado", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("troca.html?fase=8.5", { done: upTo("8.5") });
  await p.evaluate(() => {
    window.__vistoCalculando = false;
    new MutationObserver(() => { if (/Calculando/.test(document.querySelector("#analysis")?.textContent || "")) window.__vistoCalculando = true; })
      .observe(document.querySelector("#analysis"), { childList: true, subtree: true, characterData: true });
  });
  await p.locator("[data-run]").click();
  await p.waitForFunction(() => /Limite inferior/.test(document.querySelector("#analysis")?.textContent || ""), null, { timeout: 15000 });
  assert.equal(await p.evaluate(() => window.__vistoCalculando), true, "o estado de carregamento apareceu");
  assert.doesNotMatch(await txt(p.locator("#analysis")), /Calculando/, "e foi substituído pelo resultado");
  assert.deepEqual(p.errors, []);
});

test("Estabilidade de layout: o tabuleiro não se move nem muda de tamanho quando o feedback aparece", async (t) => {
  if (!app) return t.skip(SKIP);
  const caixa = async (p, id) => { const b = await p.locator(`svg.v g.cell[data-id="${id}"]`).first().boundingBox(); return [b.x, b.y, b.width].map(Math.round); };
  const casos = [
    ["troca.html", upTo("6.4"), "A1", async (p) => { await p.tapCell("A1"); await p.tapCell("B3"); await p.tapCell("A3"); await p.tapCell("A1"); }],      // inclui lance ilegal (mensagem longa)
    ["caminhos.html", upTo("4.3"), "A1", async (p) => { await p.tapCell("C2"); await p.tapCell("A3"); await p.tapCell("A2"); }],                    // jogadas intermediárias (a vitória exibe também a explicação da busca e redimensiona o cartão: limitação conhecida, ver docs/testes.md)
    ["pecas.html", upTo("4.6"), "A1", async (p) => { await p.tapCell("A1"); await p.locator('#peca [data-peca="queen"]').click(); await p.tapCell("A1"); await p.locator("[data-check-graus]").click(); }],
  ];
  for (const [width, height] of [[390, 844], [820, 1180], [1180, 820]]) {
    for (const [url, done, id, agir] of casos) {
      const p = await app.open(url, { done, width, height });
      const antes = await caixa(p, id);
      await agir(p); await p.waitForTimeout(400);
      assert.deepEqual(await caixa(p, id), antes, `${url} @${width}×${height}: o layout deslocou ao aparecer o feedback`);
      assert.deepEqual(p.errors, []);
    }
  }
});

test("Aviso de conclusão (toast): aparece sobre a atividade mas não intercepta o toque no tabuleiro", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("explorar.html?fase=3.1", { done: upTo("3.1") });
  await p.tapCell("A1"); await p.tapCell("C3");               // conclui 1.1 e dispara o aviso
  await p.locator("#msg").waitFor({ state: "visible" });
  assert.match(await txt(p.locator("#msg")), /Fase conclu[íi]da/);
  const sobreOAviso = await p.evaluate(() => {
    const r = document.querySelector("#msg").getBoundingClientRect();
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!(e && e.closest("#msg"));
  });
  assert.equal(sobreOAviso, false, "o ponteiro atravessa o aviso");
  assert.deepEqual(p.errors, []);
});
