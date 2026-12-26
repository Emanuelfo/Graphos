import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

/* Meu Espaço (progresso, exportar/importar) e Missões (conquistas), em DOM simulado (jsdom). */
let JSDOM;
try { ({ JSDOM } = await import("jsdom")); } catch { JSDOM = null; }
const skip = JSDOM ? false : "jsdom não instalado";
const KEY = "graphos.jornada";
const v2 = JSON.stringify({ v: 2, prog: {}, done: { "1.1": { at: 1 }, "1.2": { at: 1 } }, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false });

test("Navegação principal usa os nomes Trilha e Laboratório", { skip }, async () => {
  const w = await abrir("missoes");
  const labels = [...w.document.querySelectorAll(".nav__rotulo")].map((el) => el.textContent);
  assert.deepEqual(labels.slice(0, 2), ["Trilha", "Laboratório"]);
});

async function abrir(pagina, armazenamento = {}) {
  const html = await readFile(`paginas/${pagina}.html`, "utf8");
  const scripts = [...html.matchAll(/<script defer src="\.\.\/([^"]+)"><\/script>/g)].map((m) => m[1]);
  const dom = new JSDOM(html, { url: `http://localhost/paginas/${pagina}.html`, runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window;
  w.Element.prototype.scrollIntoView = () => {};
  Object.entries(armazenamento).forEach(([k, v]) => w.localStorage.setItem(k, v));
  for (const s of scripts) w.eval(await readFile(s, "utf8"));
  return w;
}

test("Missões: lista as 16 conquistas do motor, todas pendentes sem progresso", { skip }, async () => {
  const w = await abrir("missoes");
  assert.equal(w.document.querySelectorAll(".conquista").length, 16);
  assert.equal(w.document.querySelectorAll(".conquista--obtida").length, 0);
  assert.match(w.document.querySelector(".cabecalho-pagina p").textContent, /^0 de 16/);
});

test("Missões: a conquista 'Primeiro passo' aparece obtida com progresso salvo", { skip }, async () => {
  const w = await abrir("missoes", { [KEY]: v2 });
  assert.ok(w.document.querySelectorAll(".conquista--obtida").length >= 1);
});

test("Meu Espaço: resume o progresso migrado (2 fases) e mantém as áreas pessoais", { skip }, async () => {
  const w = await abrir("meu-espaco", { [KEY]: v2 });
  assert.match(w.document.querySelector(".resumo").textContent, /Fases\s*2\s*de 54/);
  assert.equal(w.document.querySelectorAll(".grade .cartao").length, 4);
});

test("Meu Espaço: importar sobre progresso existente pede confirmação e só então substitui, guardando cópia", { skip }, async () => {
  const w = await abrir("meu-espaco", { [KEY]: JSON.stringify({ v: 3, prog: {}, done: { "1.1": { at: 1, legacy: false } }, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false }) });
  const I = w.GraphosImportacao;
  const texto = I.exportar({ read: (k) => (k === KEY ? v2 : null) });
  const atual = w.localStorage.getItem(KEY);
  const input = w.document.getElementById("arquivo");
  const FR = w.FileReader;
  const enviar = async () => {
    Object.defineProperty(input, "files", { value: [new w.File([texto], "p.json", { type: "application/json" })], configurable: true });
    input.dispatchEvent(new w.Event("change"));
    await new Promise((r) => setTimeout(r, 50));
  };
  await enviar();
  assert.match(w.document.querySelector(".aviso").textContent, /Já existe progresso/);
  assert.equal(w.localStorage.getItem(KEY), atual, "nada mudou antes da confirmação");
  w.document.getElementById("substituir").click();
  assert.equal(w.localStorage.getItem(KEY + ".antes-da-importacao"), atual);
  assert.match(w.document.querySelector(".aviso--ok").textContent, /importado/);
  assert.ok(FR);
});

test("Meu Espaço: arquivo inválido é recusado com mensagem e não grava nada", { skip }, async () => {
  const w = await abrir("meu-espaco");
  const input = w.document.getElementById("arquivo");
  Object.defineProperty(input, "files", { value: [new w.File(["isto não é json"], "x.json")], configurable: true });
  input.dispatchEvent(new w.Event("change"));
  await new Promise((r) => setTimeout(r, 50));
  assert.match(w.document.querySelector(".aviso--erro").textContent, /JSON válido/);
  assert.equal(w.localStorage.getItem(KEY), null);
});

test("Laboratório: a página principal só leva às ferramentas novas", { skip }, async () => {
  const w = await abrir("laboratorio");
  const links = [...w.document.querySelectorAll("#modulos a")].map((a) => a.getAttribute("href"));
  assert.deepEqual(links, ["experimento-guarini.html", "explorador-grafos.html", "sandbox-cavalos.html", "explorador-grafos.html?algo=1", "explorador-grafos.html?rede=0", "xadrez960.html", "sandbox-cavalos.html?hip=1"]);
});
