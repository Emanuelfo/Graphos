import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";
const txt = async (loc) => (await loc.innerText()).replace(/\s+/g, " ").trim();
const toast = (p) => p.locator("#msg");
const maisOpcoes = (p) => p.getByText("Mais opções").click();
/* Conjunto de ids citados depois de um marcador (a ordem em que o motor lista não importa). */
const ids = (s, depois) => new Set(s.slice(s.indexOf(depois) + depois.length).match(/\b[A-Z]\d+\b/g) || []);
const mesmoConjunto = (obtido, esperado) => assert.deepEqual([...obtido].sort(), [...esperado].sort());

/* ---------------- Estrutura ---------------- */
test("Estrutura: criar tabuleiro, ativar/remover casas, dimensões inválidas e persistência", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("estrutura.html");
  assert.match(await txt(p.locator("#bcap")), /4×3 · 12 casas/);
  await p.tapCell("B2");
  assert.match(await txt(p.locator("#bcap")), /11 casas/, "tocar numa casa a remove");
  await p.tapCell("B2");
  assert.match(await txt(p.locator("#bcap")), /12 casas/, "tocar de novo a restaura");

  await p.fill("#rows", "0"); await p.locator("#mk").click();
  assert.match(await txt(toast(p)), /Dimens[õo]es inv[áa]lidas/);
  assert.match(await txt(p.locator("#bcap")), /4×3/, "dimensão inválida não altera o tabuleiro");
  await p.fill("#rows", "21"); await p.locator("#mk").click();
  assert.match(await txt(p.locator("#bcap")), /4×3/, "acima de 20 também é recusado");

  await p.fill("#rows", "2"); await p.fill("#cols", "5"); await p.locator("#mk").click();
  assert.match(await txt(p.locator("#bcap")), /2×5 · 10 casas/);
  await p.reload(); await p.waitForTimeout(400);
  assert.match(await txt(p.locator("#bcap")), /2×5 · 10 casas/, "o tabuleiro persiste após recarregar");
  assert.deepEqual(p.errors, []);
});

test("Estrutura: modo Problema dos Cavalos (colocar, trocar de cor, remover) e regra de casa removida", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("estrutura.html");
  assert.equal(await p.locator("#pieces").isHidden(), true);
  await p.locator('[data-kind="cavalos"]').click();
  assert.equal(await p.locator("#pieces").isVisible(), true);
  await p.locator('[data-tool="W"]').click(); await p.tapCell("A1");
  assert.match(await txt(p.locator("#count")), /1 brancos · .*0 pretos/);
  await p.locator('[data-tool="B"]').click(); await p.tapCell("A1");     // mesma casa: troca de cor
  assert.match(await txt(p.locator("#count")), /0 brancos · .*1 pretos/);
  await p.locator('[data-tool="cells"]').click(); await p.tapCell("C2"); // remove C2
  await p.locator('[data-tool="W"]').click(); await p.tapCell("C2");
  assert.match(await txt(toast(p)), /Casa removida/);
  assert.match(await txt(p.locator("#count")), /0 brancos · .*1 pretos/, "cavalo não entra em casa removida");
  await p.locator("#clear-pieces").click();
  assert.match(await txt(p.locator("#count")), /0 brancos · .*0 pretos/);
  assert.deepEqual(p.errors, []);
});

test("Estrutura: texto (aplicar válido e inválido) e tabuleiro aleatório com porcentagem exata", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("estrutura.html");
  await maisOpcoes(p);
  await p.fill("#cfg", "##\n#."); await p.locator("#cfg-apply").click();
  assert.match(await txt(p.locator("#bcap")), /2×2 · 3 casas/);
  await p.fill("#cfg", "xyz"); await p.locator("#cfg-apply").click();        // sem nenhuma casa válida
  assert.match(await txt(p.locator("#bcap")), /1×3 · 0 casas|2×2 · 3 casas/);
  await p.fill("#cfg", ""); await p.locator("#cfg-apply").click();
  assert.match(await txt(toast(p)), /Texto inv[áa]lido/);
  await p.fill("#rr", "6"); await p.fill("#rc", "6"); await p.fill("#rp", "50");
  await p.locator("#gen").click();
  assert.match(await txt(p.locator("#bcap")), /6×6 · 18 casas/, "50% de 36 casas removidas deixa 18");
  await p.fill("#rp", "100"); await p.locator("#gen").click();
  assert.match(await txt(toast(p)), /Par[âa]metros inv[áa]lidos/);
  assert.deepEqual(p.errors, []);
});

/* ---------------- Regras ---------------- */
test("Regras: tocar numa casa mostra exatamente as casas ligadas pela regra do cavalo", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("regras.html");
  assert.equal(await p.locator("#rule-offsets tr").count(), 9, "cabeçalho + 8 deslocamentos do cavalo");
  assert.match(await txt(p.locator("#sel-info")), /Toque numa casa/);
  await p.tapCell("B2");                                   // em 4×3, B2 só liga a D1 e D3
  const info = await txt(p.locator("#sel-info"));
  mesmoConjunto(ids(info, "→"), ["D1", "D3"]);
  assert.match(info, /2 rela/);
  assert.equal(await p.locator("svg.v g.cell.nb").count(), 2, "duas casas destacadas");
  await p.tapCell("A1");                                   // A1 liga a B3 e C2
  mesmoConjunto(ids(await txt(p.locator("#sel-info")), "→"), ["B3", "C2"]);
  await p.tapCell("A1");
  assert.match(await txt(p.locator("#sel-info")), /Toque numa casa/, "tocar de novo desmarca");
  assert.deepEqual(p.errors, []);
});

/* ---------------- Grafo ---------------- */
test("Grafo: resumo, seleção pelo desenho e pela lista, e aviso de componentes", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("grafo.html");
  const resumo = await txt(p.locator("#gsum"));
  assert.match(resumo, /12 vértices/); assert.match(resumo, /14 arestas/);
  assert.equal(await p.locator("#adj tr[data-id]").count(), 12);
  assert.match(await txt(p.locator("#gsel")), /Toque num vértice/);
  await p.tapCell("B2");
  const gs = await txt(p.locator("#gsel"));
  assert.match(gs, /B2 · grau 2/); mesmoConjunto(ids(gs, "Vizinhos:"), ["D1", "D3"]);
  assert.equal(await p.locator("#adj tr.cur").count(), 1);
  await p.locator('#adj tr[data-id="C1"]').click();        // seleção pela lista
  assert.match(await txt(p.locator("#gsel")), /C1 · grau 3/);
  assert.equal(await p.locator("#adj tr.cur td").first().innerText(), "C1");
  await p.locator('#adj tr[data-id="C1"]').click();
  assert.match(await txt(p.locator("#gsel")), /Toque num vértice/, "clicar de novo desmarca");

  // 1×3: o cavalo não tem saltos; o grafo vira 3 vértices isolados
  await p.goto(`${app.base}/estrutura.html`);
  await maisOpcoes(p); await p.fill("#cfg", "###"); await p.locator("#cfg-apply").click();
  await p.goto(`${app.base}/grafo.html`); await p.waitForTimeout(400);
  assert.match(await txt(p.locator("#gsum")), /3 componentes conexas e 3 v[ée]rtice\(s\) isolado/);
  await p.tapCell("A2");
  assert.match(await txt(p.locator("#gsel")), /isolado/i);
  assert.deepEqual(p.errors, []);
});

/* ---------------- Geometria ---------------- */
test("Geometria: o número de cruzamentos depende da disposição (grade 35, círculo 40, forças 0) e persiste", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("geometria.html");
  const metricas = () => txt(p.locator("#metrics"));
  assert.match(await metricas(), /Cruzamentos 35.*Grade/);
  await p.getByRole("button", { name: "Círculo", exact: true }).click(); await p.waitForTimeout(600);
  assert.match(await metricas(), /Cruzamentos 40.*C[íi]rculo/);
  await p.getByRole("button", { name: "Forças", exact: true }).click(); await p.waitForTimeout(600);
  assert.match(await metricas(), /Cruzamentos 0 .*For[çc]as/, "o grafo do cavalo 4×3 é planar");
  assert.equal(await p.locator('#layouts button[aria-pressed="true"]').count(), 1);
  await p.getByRole("button", { name: "Nova disposição por forças" }).click(); await p.waitForTimeout(600);
  assert.match(await metricas(), /Cruzamentos 0 /);
  await p.getByRole("button", { name: "Grade", exact: true }).click(); await p.waitForTimeout(600);
  assert.match(await metricas(), /Cruzamentos 35/, "voltar à grade restaura a contagem");
  await p.getByRole("button", { name: "Círculo", exact: true }).click(); await p.waitForTimeout(500);
  await p.reload(); await p.waitForTimeout(500);
  assert.match(await metricas(), /Cruzamentos 40.*C[íi]rculo/, "a disposição escolhida persiste");
  assert.deepEqual(p.errors, []);
});

/* ---------------- Análise ---------------- */
test("Análise: propriedades, caminho mínimo, origem sem destino e componentes diferentes", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("analise.html");
  const st = await txt(p.locator("#stats"));
  assert.match(st, /Vértices 12/); assert.match(st, /Arestas 14/); assert.match(st, /Grau médio 2\.33/); assert.match(st, /Diâmetro 5/);
  assert.match(await txt(p.locator("#path-res")), /Escolha origem e destino/);
  await p.locator("#origin").selectOption("A1");
  assert.match(await txt(p.locator("#path-res")), /Escolha origem e destino/, "só a origem não basta");
  await p.locator("#dest").selectOption("D3");
  assert.match(await txt(p.locator("#path-res")), /Distância: 3 arestas A1 → B3 → C1 → D3/);
  await p.reload(); await p.waitForTimeout(400);
  assert.equal(await p.locator("#origin").inputValue(), "A1", "origem persiste");
  assert.match(await txt(p.locator("#path-res")), /Distância: 3/);

  await p.goto(`${app.base}/estrutura.html`);
  await maisOpcoes(p); await p.fill("#cfg", "###"); await p.locator("#cfg-apply").click();
  await p.goto(`${app.base}/analise.html`); await p.waitForTimeout(400);
  assert.match(await txt(p.locator("#stats")), /Componentes 3/);
  await p.locator("#origin").selectOption("A1"); await p.locator("#dest").selectOption("A3");
  assert.match(await txt(p.locator("#path-res")), /N[ãa]o h[áa] caminho/);
  assert.deepEqual(p.errors, []);
});

/* ---------------- Solução ---------------- */
test("Solução: estado vazio com saída real; exemplo carregado calcula 16 movimentos e o player percorre a sequência", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("solucao.html");
  assert.match(await txt(p.locator("#sol-title")), /Sem problema definido/);
  assert.equal(await p.locator("[data-example]").count(), 1);
  await p.locator("[data-example]").click();
  await p.waitForURL(/estrutura\.html/);
  await p.goto(`${app.base}/solucao.html`); await p.waitForTimeout(500);
  assert.match(await txt(p.locator("#sol-title")), /Troca de cavalos/);
  await p.locator("#run").click();
  await p.locator("#move-counter").waitFor({ timeout: 15000 });
  await p.waitForFunction(() => /16/.test(document.querySelector("#sol")?.innerText || ""), null, { timeout: 15000 });
  const sol = await txt(p.locator("#sol"));
  assert.match(sol, /Movimentos 16/); assert.match(sol, /Estados explorados 2940/);
  assert.equal(await p.locator('[data-s="-1"]').isDisabled(), true, "no início não há passo anterior");
  assert.equal(await txt(p.locator("#move-counter")), "00");
  await p.locator('[data-s="1"]').click(); await p.waitForTimeout(500);
  assert.equal(await txt(p.locator("#move-counter")), "01");
  await p.locator('[data-j="16"]').click(); await p.waitForTimeout(900);
  assert.equal(await txt(p.locator("#move-counter")), "16", "ir direto ao último movimento");
  assert.equal(await p.locator('[data-s="1"]').isDisabled(), true, "no fim não há passo seguinte");
  assert.deepEqual(p.errors, []);
});
