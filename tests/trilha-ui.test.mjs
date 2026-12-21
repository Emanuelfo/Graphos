import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

/* Testes da interface da trilha (DOM simulado com jsdom: sem layout nem CSS; valida montagem, estados e interação).
   Não substituem os testes de navegador real (referencia/site-antigo/tests/e2e), que exigem Chromium. */
let JSDOM;
try { ({ JSDOM } = await import("jsdom")); } catch { JSDOM = null; }
const skip = JSDOM ? false : "jsdom não instalado (npm install)";

const html = await readFile("index.html", "utf8");
const scripts = [...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const v3 = (ids) => JSON.stringify({ v: 3, prog: {}, done: Object.fromEntries(ids.map((k) => [k, { at: 1, legacy: false }])), bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false });
const cadeia = (n) => { const out = []; for (let w = 1, k = 1; out.length < n; ) { out.push(`${w}.${k}`); const q = [5, 5, 5, 9, 7, 8, 8, 7][w - 1]; if (k === q) { w++; k = 1; } else k++; } return out; };

async function abrir({ seed = null, busca = "" } = {}) {
  const dom = new JSDOM(html, { url: "http://localhost/index.html" + busca, runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window;
  w.Element.prototype.scrollIntoView = () => {};
  if (seed) w.localStorage.setItem("graphos.jornada", seed);
  for (const s of scripts) w.eval(await readFile(s, "utf8"));
  return w;
}
const nos = (w) => [...w.document.querySelectorAll(".no")];

test("trilha: 54 vértices, 8 faixas de seção, 53 arestas, cabeçalho e navegação", { skip }, async () => {
  const w = await abrir();
  assert.equal(nos(w).length, 54);
  assert.equal(w.document.querySelectorAll(".secao-banner").length, 8);
  assert.equal(w.document.querySelectorAll(".trilha__linhas line").length, 53);
  assert.equal(w.document.getElementById("trilha-progresso").textContent, "0 de 54 fases · 0 XP");
  assert.equal(w.document.querySelectorAll(".nav__item").length, 5);
});

test("trilha: sem progresso, só a fase 1.1 é a próxima; todas as outras ficam bloqueadas e acessíveis", { skip }, async () => {
  const w = await abrir();
  const ns = nos(w);
  assert.equal(ns.filter((n) => n.classList.contains("no--proximo")).map((n) => n.dataset.id).join(), "1.1");
  assert.equal(ns.filter((n) => n.classList.contains("no--bloqueado")).length, 53);
  ns.forEach((n) => assert.ok(n.getAttribute("aria-label").startsWith(`Fase ${n.dataset.id}:`)));
  ns.filter((n) => n.classList.contains("no--bloqueado")).forEach((n) => assert.equal(n.getAttribute("aria-disabled"), "true"));
  assert.equal(w.document.querySelectorAll(".aresta--feita").length, 0);
});

test("trilha: com 20 fases concluídas, a 21ª é a próxima e as arestas percorridas ficam em destaque", { skip }, async () => {
  const w = await abrir({ seed: v3(cadeia(20)) });
  const ns = nos(w);
  assert.equal(ns.filter((n) => n.classList.contains("no--concluido")).length, 20);
  assert.equal(ns.find((n) => n.classList.contains("no--proximo")).dataset.id, "4.6");
  assert.equal(w.document.querySelectorAll(".aresta--feita").length, 20);
  assert.match(w.document.getElementById("trilha-progresso").textContent, /^20 de 54 fases/);
});

test("trilha: progresso salvo na versão 2 é migrado e aparece na trilha sem apagar o original", { skip }, async () => {
  const v2 = JSON.stringify({ v: 2, prog: {}, done: { "1.1": { at: 1 }, "1.2": { at: 1 }, "1.3": { at: 1 } }, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false });
  const w = await abrir({ seed: v2 });
  assert.equal(nos(w).filter((n) => n.classList.contains("no--concluido")).length, 3);
  assert.equal(w.localStorage.getItem("graphos.jornada.v2"), v2);
  assert.equal(w.localStorage.getItem("graphos.jornada.copia"), v2);
});

test("seção 7: faixa de transição, vértice de entrada próprio, casas removidas e região tingida", { skip }, async () => {
  const w = await abrir();
  const d = w.document;
  assert.equal(d.querySelectorAll(".portal").length, 1);
  assert.match(d.querySelector(".portal").textContent, /Derivações irregulares/);
  assert.equal(d.querySelectorAll(".no--entrada").length, 1);
  assert.equal(d.querySelector(".no--entrada").dataset.id, "7.1");
  assert.equal(d.querySelectorAll(".fantasma").length, 4);
  assert.equal(d.querySelectorAll(".regiao-irregular").length, 1);
  /* o portal vem antes da faixa da seção 7 */
  const top = (el) => parseInt(el.style.top, 10);
  assert.ok(top(d.querySelector(".portal")) < top(d.querySelector(".secao-banner--irregulares")));
  /* nenhuma outra seção recebe o tratamento */
  assert.equal(d.querySelectorAll(".secao-banner--irregulares").length, 1);
});

test("layout: vértices em ordem vertical, sem sobreposição, alternando para os dois lados", { skip }, async () => {
  const w = await abrir();
  const ns = nos(w).map((n) => ({ id: n.dataset.id, x: parseFloat(n.style.left), y: parseInt(n.style.top, 10) }));
  for (let i = 1; i < ns.length; i++) assert.ok(ns[i].y - ns[i - 1].y >= 112, `espaço vertical em ${ns[i].id}`);
  ns.forEach((n) => assert.ok(n.x >= 20 && n.x <= 80, `x em ${n.id}`));
  const dentro = ns.filter((n) => n.id.startsWith("4."));
  assert.ok(dentro.some((n) => n.x < 45) && dentro.some((n) => n.x > 55), "alterna esquerda/direita");
  /* nenhuma faixa de seção cobre um vértice */
  const faixas = [...w.document.querySelectorAll(".secao-banner, .portal")].map((b) => [parseInt(b.style.top, 10), parseInt(b.style.top, 10) + 130]);
  ns.forEach((n) => faixas.forEach(([a, b]) => assert.ok(n.y < a - 40 || n.y > b + 40, `faixa cobre ${n.id}`)));
});

test("interação: fase bloqueada explica o que falta; a próxima oferece 'Começar'; a concluída oferece 'Revisar'", { skip }, async () => {
  const w = await abrir({ seed: v3(["1.1"]) });
  const d = w.document;
  d.querySelector('.no[data-id="1.4"]').click();
  assert.match(d.querySelector(".fase-info").textContent, /Conclua antes a fase 1\.2/);
  assert.equal(d.querySelector(".fase-info__acao"), null, "fase bloqueada não tem ação");
  d.querySelector('.no[data-id="1.2"]').click();
  const info = d.querySelector(".fase-info");
  assert.match(info.textContent, /Próxima fase/);
  const ir = info.querySelector("a.fase-info__acao");
  assert.equal(ir.textContent, "Começar");
  assert.equal(ir.getAttribute("href"), "paginas/fases/licao.html?fase=1.2");
  d.querySelector('.no[data-id="1.1"]').click();
  const rev = d.querySelector(".fase-info a.fase-info__acao");
  assert.match(rev.textContent, /Revisar/);
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
  assert.equal(d.querySelector(".fase-info"), null);
});

test("cada uma das 54 fases abre uma atividade que existe no projeto", { skip }, async () => {
  const { existsSync } = await import("node:fs");
  const w = await abrir({});
  const P = w.Graphos.jornada.PHASES;
  assert.equal(P.length, 54);
  for (const p of P) assert.ok(existsSync("paginas/fases/" + p.href.split("?")[0]), `fase ${p.id}: página ${p.href} não existe`);
});

test("armazenamento indisponível: aviso visível", { skip }, async () => {
  const dom = new JSDOM(html, { url: "http://localhost/index.html", runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window;
  w.Element.prototype.scrollIntoView = () => {};
  w.Storage.prototype.setItem = () => { throw new Error("cheio"); };
  for (const s of scripts) w.eval(await readFile(s, "utf8"));
  assert.equal(w.document.getElementById("trilha-aviso").hidden, false);
});
