import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

/* Página de Ranking em DOM simulado. O conta.js real é trocado por um estado de acesso fixo. */
let JSDOM;
try { ({ JSDOM } = await import("jsdom")); } catch { JSDOM = null; }
const skip = JSDOM ? false : "jsdom não instalado";

const espera = () => new Promise((r) => setTimeout(r, 20));
const linha = (posicao, extra = {}) => ({ posicao, usuario: "u" + posicao, fases: 5, ofensiva: 2, voce: false, ...extra });
const ok = (corpo) => async () => ({ ok: true, json: async () => corpo });

async function abrir(acesso, buscar) {
  const html = await readFile("paginas/ranking.html", "utf8");
  const w = new JSDOM(html, { url: "http://localhost/paginas/ranking.html", runScripts: "outside-only" }).window;
  for (const s of ["js/icones.js", "js/dados/modulos.js", "js/componentes.js"]) w.eval(await readFile(s, "utf8"));
  w.Graphos.conta = { pronto: Promise.resolve(acesso) };
  w.fetch = buscar;
  w.eval(await readFile("js/paginas/ranking.js", "utf8"));
  await espera();
  return w;
}
const texto = (w) => w.document.getElementById("conteudo").textContent;

test("Ranking: visitante vê a lista e o convite para entrar, sem posição", { skip }, async () => {
  const w = await abrir("visitante", ok({ top: [linha(1)], voce: null }));
  assert.equal(w.document.querySelectorAll("tbody tr").length, 1);
  assert.match(texto(w), /Entre para participar/);
  assert.doesNotMatch(texto(w), /Sua posição/);
  assert.equal(w.document.querySelector(".ranking__voce a").getAttribute("href"), "../paginas/entrar.html");
});

test("Ranking: destaca o logado", { skip }, async () => {
  const eu = linha(2, { voce: true });
  const w = await abrir("autenticado", ok({ top: [linha(1), eu], voce: eu }));
  assert.equal(w.document.querySelectorAll(".ranking__eu").length, 1);
  assert.match(texto(w), /Sua posição: 2º/);
});

test("Ranking: mostra a posição de quem está fora dos 50", { skip }, async () => {
  const w = await abrir("autenticado", ok({ top: Array.from({ length: 50 }, (_, i) => linha(i + 1)), voce: linha(73, { voce: true }) }));
  assert.equal(w.document.querySelectorAll("tbody tr").length, 50);
  assert.match(texto(w), /Sua posição: 73º/);
});

test("Ranking: logado com zero fases recebe convite para a trilha; lista vazia tem aviso", { skip }, async () => {
  const w = await abrir("autenticado", ok({ top: [], voce: null }));
  assert.match(texto(w), /Comece a trilha/);
  assert.match(texto(w), /Ninguém no ranking ainda/);
  assert.equal(w.document.querySelector(".ranking__voce a").getAttribute("href"), "../index.html");
});

test("Ranking: carregando, depois erro, e tentar de novo recupera", { skip }, async () => {
  let responder;
  const w = await abrir("visitante", () => new Promise((r) => { responder = r; }));
  assert.match(texto(w), /Carregando o ranking/);
  responder({ ok: false, status: 500 });
  await espera();
  assert.match(texto(w), /Não foi possível carregar/);
  w.fetch = ok({ top: [linha(1)], voce: null });
  w.document.querySelector("button.botao").click();
  await espera();
  assert.equal(w.document.querySelectorAll("tbody tr").length, 1);
});

test("Ranking: nome de usuário é tratado como texto, não como HTML", { skip }, async () => {
  const w = await abrir("visitante", ok({ top: [linha(1, { usuario: "<img src=x>" })], voce: null }));
  assert.equal(w.document.querySelectorAll("#ranking img").length, 0);
});

test("Cadastro: avisa o que fica visível no ranking, inclusive para visitantes", async () => {
  const html = await readFile("paginas/cadastro.html", "utf8");
  assert.match(html, /nome de usuário, número de fases concluídas e ofensiva ficam visíveis no ranking, inclusive para visitantes/);
});
