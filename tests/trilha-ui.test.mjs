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

test("trilha: 54 vértices, um painel de seção, 7 transições, 53 arestas, cabeçalho e navegação", { skip }, async () => {
  const w = await abrir();
  assert.equal(nos(w).length, 54);
  assert.equal(w.document.querySelectorAll(".painel-secao").length, 1);
  assert.equal(w.document.querySelectorAll(".transicao").length, 7);
  assert.equal(w.document.querySelectorAll(".secao-banner, .portal").length, 0);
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

test("seção 7: transição violeta, vértice de entrada próprio, casas removidas e região tingida", { skip }, async () => {
  const d = (await abrir()).document;
  assert.match(d.querySelector(".transicao--irregulares").textContent, /irregularidades/);
  assert.equal(d.querySelectorAll(".no--entrada").length, 1);
  assert.equal(d.querySelector(".no--entrada").dataset.id, "7.1");
  assert.equal(d.querySelectorAll(".fantasma").length, 4);
  assert.equal(d.querySelectorAll(".regiao-irregular").length, 1);
});

test("painel único: acompanha a rolagem pelas 8 seções, na descida e na subida", { skip }, async () => {
  const w = await abrir();
  const d = w.document, mapa = d.getElementById("trilha"), mundos = w.Graphos.jornada.WORLDS;
  w.requestAnimationFrame = (f) => f();
  const inicios = [0, ...[...d.querySelectorAll(".transicao")].map((t) => parseInt(t.style.top, 10))];
  const artes = new Set();
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0]) {
    /* coloca o início da seção i um pouco acima do ponto de foco */
    mapa.getBoundingClientRect = () => ({ top: w.innerHeight * 0.4 - inicios[i] - 40 });
    w.dispatchEvent(new w.Event("scroll"));
    assert.equal(d.getElementById("trilha-titulo").textContent, `Seção ${i + 1}`);
    assert.equal(d.getElementById("trilha-nome").textContent, mundos[i].nome);
    assert.equal(d.getElementById("trilha-resumo").textContent, mundos[i].resumo);
    assert.equal(d.getElementById("trilha-secao-prog").textContent, `0/${mundos[i].fases.length}`);
    artes.add(d.getElementById("trilha-arte").innerHTML);
  }
  assert.equal(artes.size, 8, "uma ilustração por seção");
});

test("layout: vértices em ordem vertical, sem sobreposição, alternando para os dois lados", { skip }, async () => {
  const w = await abrir();
  const ns = nos(w).map((n) => ({ id: n.dataset.id, x: parseFloat(n.style.left), y: parseInt(n.style.top, 10) }));
  for (let i = 1; i < ns.length; i++) assert.ok(ns[i].y - ns[i - 1].y >= 112, `espaço vertical em ${ns[i].id}`);
  ns.forEach((n) => assert.ok(n.x >= 20 && n.x <= 80, `x em ${n.id}`));
  const dentro = ns.filter((n) => n.id.startsWith("4."));
  assert.ok(dentro.some((n) => n.x < 45) && dentro.some((n) => n.x > 55), "alterna esquerda/direita");
  /* nenhuma faixa de seção cobre um vértice */
  const faixas = [...w.document.querySelectorAll(".transicao")].map((b) => [parseInt(b.style.top, 10), parseInt(b.style.top, 10) + 72]);
  ns.forEach((n) => faixas.forEach(([a, b]) => assert.ok(n.y < a - 34 || n.y > b + 34, `faixa cobre ${n.id}`)));
});

const clicar = (w, id) => w.document.querySelector(`.no[data-id="${id}"]`).click();
const janela = (w) => w.document.querySelector(".fase-info");

test("entrada: fase não concluída (mesmo já iniciada) é link direto, sem janela", { skip }, async () => {
  const iniciada = JSON.parse(v3(["1.1"]));
  iniciada.prog = { "1.2": ["evidência parcial"] };
  for (const seed of [v3(["1.1"]), JSON.stringify(iniciada)]) {
    const w = await abrir({ seed });
    const no = w.document.querySelector('.no[data-id="1.2"]');
    assert.equal(no.tagName, "A");
    assert.equal(no.getAttribute("href"), "paginas/fases/licao.html?fase=1.2");
    clicar(w, "1.2");
    assert.equal(janela(w), null);
  }
});

test("entrada: fase concluída pede confirmação; Cancelar e Escape fecham e devolvem o foco", { skip }, async () => {
  const w = await abrir({ seed: v3(["1.1"]) });
  const d = w.document, no = d.querySelector('.no[data-id="1.1"]');
  clicar(w, "1.1");
  assert.match(janela(w).textContent, /já concluiu a fase 1\.1/);
  assert.deepEqual([...janela(w).querySelectorAll(".fase-info__acao")].map((e) => e.textContent), ["Cancelar", "Refazer fase"]);
  assert.equal(janela(w).querySelector("a").getAttribute("href"), "paginas/fases/" + w.Graphos.jornada.phase("1.1").href);
  janela(w).querySelector("[data-cancelar]").click();
  assert.equal(janela(w), null);
  assert.equal(d.activeElement, no);
  clicar(w, "1.1");
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
  assert.equal(janela(w), null);
});

test("entrada: fase bloqueada continua só explicando o que falta", { skip }, async () => {
  const w = await abrir({ seed: v3(["1.1"]) });
  clicar(w, "1.4");
  assert.match(janela(w).textContent, /Conclua antes a fase 1\.2/);
  assert.equal(janela(w).querySelector(".fase-info__acao"), null);
});

test("entrada: nas 54 fases de todas as seções, só as concluídas pedem confirmação", { skip }, async () => {
  const todas = cadeia(54);
  for (const n of [0, 5, 10, 15, 24, 31, 39, 47, 53]) {
    const w = await abrir({ seed: v3(todas.slice(0, n)) });
    const no = w.document.querySelector(`.no[data-id="${todas[n]}"]`);
    assert.equal(no.tagName, "A", todas[n]);
    assert.equal(no.getAttribute("href"), "paginas/fases/" + w.Graphos.jornada.phase(todas[n]).href);
  }
  const w = await abrir({ seed: v3(todas) });
  for (const id of todas) {
    clicar(w, id);
    assert.equal(janela(w).querySelector("a").getAttribute("href"), "paginas/fases/" + w.Graphos.jornada.phase(id).href, id);
  }
});

test("refazer as 54 fases não repete XP nem GCoins", { skip }, async () => {
  const w = await abrir();
  const J = w.Graphos.jornada;
  const tudo = () => J.PHASES.flatMap((p) => p.needs.flatMap((n) => J.evidence(n)));
  tudo();
  assert.equal(J.doneCount(), 54);
  const foto = () => JSON.stringify([J.xp(), J._state().done, J._state().bonus,
    Object.entries({ ...w.localStorage }).filter(([k]) => /carteira|economia|gcoin/i.test(k))]);
  assert.ok(w.localStorage.getItem("graphos.carteira"), "a primeira conclusão credita a carteira");
  const antes = foto();
  const eventos = tudo();
  assert.ok(eventos.some((e) => e.type === "revisao"));
  assert.ok(eventos.every((e) => e.type !== "fase" && e.type !== "mundo"));
  assert.equal(foto(), antes);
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
