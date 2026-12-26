import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

/* Perfil em DOM simulado (jsdom): nome vindo da sessão e ausência da antiga área pessoal. */
let JSDOM;
try { ({ JSDOM } = await import("jsdom")); } catch { JSDOM = null; }
const skip = JSDOM ? false : "jsdom não instalado";

/* usuario = null simula visitante que escolheu continuar sem conta. */
async function abrir(usuario) {
  const html = await readFile("paginas/perfil.html", "utf8");
  const dom = new JSDOM(html, { url: "http://localhost/paginas/perfil.html", runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window;
  const resposta = (status, corpo) => ({ ok: status < 400, status, text: async () => JSON.stringify(corpo) });
  w.fetch = async (url) => {
    if (url === "/api/auth/sessao") return usuario ? resposta(200, { usuario }) : resposta(401, { mensagem: "Sessão não encontrada." });
    return resposta(200, { dados: {} });
  };
  if (!usuario) w.sessionStorage.setItem("graphos_modo_local", "1");
  for (const m of html.matchAll(/<script defer src="\.\.\/([^"]+)"><\/script>/g)) w.eval(await readFile(m[1], "utf8"));
  await w.Graphos.conta.pronto;
  return w;
}
const nome = (w) => w.document.getElementById("perfil-nome").textContent;
const papel = (w) => w.document.getElementById("perfil-papel");

test("Perfil: cada conta vê o próprio nome no banner, inclusive ao recarregar e redesenhar", { skip }, async () => {
  for (const conta of [{ id: 1, usuario: "ana_grafos" }, { id: 2, usuario: "nome_bem_longo_de_trinta_carac" }, { id: 1, usuario: "ana_grafos" }]) {
    const w = await abrir(conta);
    assert.equal(nome(w), conta.usuario);
    assert.equal(papel(w).hidden, false);
    w.document.getElementById("ver").click();
    assert.equal(nome(w), conta.usuario);
    w.close();
  }
});

test("Perfil: visitante vê identificação genérica, sem ir para o login", { skip }, async () => {
  const w = await abrir(null);
  assert.equal(w.Graphos.conta.estado, "visitante");
  assert.equal(nome(w), "Visitante");
  assert.equal(papel(w).hidden, true);
  w.close();
});

test("Perfil: mantém estatísticas, conquistas e atividades, sem links para a área removida", { skip }, async () => {
  const w = await abrir(null);
  const d = w.document;
  assert.equal(d.querySelectorAll(".numero").length, 6);
  assert.ok(d.querySelector("#t-con"));
  assert.match(d.querySelector(".perfil__lado").textContent, /Atividades recentes[\s\S]*Em destaque/);
  assert.equal(d.querySelector('a[href*="meu-espaco"], #t-esp'), null);
  assert.equal(d.querySelector(".perfil__principal > .perfil__lado"), null);
  assert.equal(d.querySelector(".botao").getAttribute("href"), "../index.html");
  w.close();
});
