import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const codigo = await readFile(new URL("../public/js/nucleo/conta.js", import.meta.url), "utf8");

function armazenamento() {
  const dados = new Map();
  return {
    getItem: (chave) => dados.has(chave) ? dados.get(chave) : null,
    setItem: (chave, valor) => dados.set(String(chave), String(valor)),
    removeItem: (chave) => dados.delete(chave),
    clear: () => dados.clear(),
  };
}

async function abrir({ url = "https://graphos.test/index.html", respostas = [], fetchMock, aguardar = true, dadosLocais = {}, dadosSessao = {}, paginaConta } = {}) {
  const navegacoes = [], chamadas = [];
  const body = { dataset: { raiz: "" } };
  if (paginaConta) body.dataset.conta = paginaConta;
  const listeners = new Map();
  const document = {
    body,
    getElementById: () => null,
    addEventListener(tipo, fn) { listeners.set(tipo, fn); },
    dispatchEvent(evento) { const fn = listeners.get(evento.type); if (fn) fn(evento); },
  };
  const localStorage = armazenamento(), sessionStorage = armazenamento();
  Object.entries(dadosLocais).forEach(([chave, valor]) => localStorage.setItem(chave, valor));
  Object.entries(dadosSessao).forEach(([chave, valor]) => sessionStorage.setItem(chave, valor));
  const u = new URL(url);
  const location = {
    pathname: u.pathname, search: u.search, hash: u.hash,
    replace: (destino) => navegacoes.push(["replace", destino]),
    assign: (destino) => navegacoes.push(["assign", destino]),
    reload: () => navegacoes.push(["reload"]),
  };
  class Storage {
    getItem(chave) { return this.store.getItem(chave); }
    setItem(chave, valor) { return this.store.setItem(chave, valor); }
    removeItem(chave) { return this.store.removeItem(chave); }
    clear() { return this.store.clear(); }
  }
  const storageLocal = Object.assign(Object.create(Storage.prototype), { store: localStorage });
  const storageSessao = Object.assign(Object.create(Storage.prototype), { store: sessionStorage });
  class Evento { constructor(type, init) { this.type = type; this.detail = init && init.detail; } }
  const window = {
    Graphos: {}, document, location, localStorage: storageLocal, sessionStorage: storageSessao,
    Storage, AbortController, URLSearchParams, CustomEvent: Evento,
    history: { replaceState(_state, _title, caminho) { location.pathname = caminho.split("?")[0]; location.search = caminho.includes("?") ? "?" + caminho.split("?")[1].split("#")[0] : ""; } },
    addEventListener() {},
    fetch: fetchMock || (async (rota, opcoes) => {
      chamadas.push([rota, opcoes]);
      const resposta = respostas.shift();
      if (!resposta) throw new Error("resposta de teste ausente");
      return { ok: resposta.status >= 200 && resposta.status < 300, status: resposta.status, text: async () => JSON.stringify(resposta.body || {}) };
    }),
  };
  const contexto = vm.createContext({ window, document, localStorage: storageLocal, sessionStorage: storageSessao, CustomEvent: Evento, URLSearchParams, AbortController, setTimeout, clearTimeout });
  vm.runInContext(codigo, contexto);
  const pronto = window.Graphos.conta.pronto;
  if (aguardar) await pronto;
  return { window, body, localStorage: storageLocal, sessionStorage: storageSessao, navegacoes, chamadas, pronto };
}

test("uma sessão válida autentica pelo servidor, não por localStorage", async () => {
  const p = await abrir({ respostas: [
    { status: 200, body: { usuario: { id: "7", usuario: "ana" } } },
    { status: 200, body: { dados: null } },
  ] });
  assert.equal(p.window.Graphos.conta.estado, "autenticado");
  assert.equal(p.localStorage.getItem("graphos_conta"), null);
  assert.equal(p.localStorage.getItem("graphos_conta_ativa"), "7");
  assert.deepEqual(p.navegacoes, []);
});

test("o primeiro cadastro envia o progresso local inicial ao servidor", async () => {
  const progresso = "{\"v\":3,\"done\":{}}";
  const p = await abrir({
    dadosLocais: { "graphos.jornada": progresso },
    dadosSessao: { graphos_conta_nova: "8" },
    respostas: [
      { status: 200, body: { usuario: { id: "8", usuario: "bia" } } },
      { status: 200, body: { dados: null } },
      { status: 200, body: { ok: true } },
    ],
  });
  assert.equal(p.window.Graphos.conta.estado, "autenticado");
  assert.equal(p.chamadas[2][0], "/api/estado");
  assert.deepEqual(JSON.parse(p.chamadas[2][1].body), { dados: { "graphos.jornada": progresso } });
  assert.equal(p.sessionStorage.getItem("graphos_modo_local"), null);
});

test("uma conta existente restaura o snapshot do servidor e preserva o progresso visitante", async () => {
  const p = await abrir({
    aguardar: false,
    dadosLocais: { "graphos.jornada": "progresso-visitante" },
    respostas: [
      { status: 200, body: { usuario: { id: "9", usuario: "caio" } } },
      { status: 200, body: { dados: { "graphos.jornada": "progresso-servidor" } } },
    ],
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(p.localStorage.getItem("graphos.jornada"), "progresso-servidor");
  assert.deepEqual(JSON.parse(p.localStorage.getItem("graphos_visitante_dados")), { "graphos.jornada": "progresso-visitante" });
  assert.deepEqual(p.navegacoes, [["reload"]]);
});

test("uma sessão inválida redireciona à página de login mesmo com marcador antigo no localStorage", async () => {
  const p = await abrir({ respostas: [{ status: 401, body: { mensagem: "Sessão não encontrada." } }] });
  assert.equal(p.localStorage.getItem("graphos_conta"), null);
  assert.deepEqual(p.navegacoes, [["replace", "paginas/entrar.html"]]);
});

test("uma sessão ausente mantém o formulário de login sem exibir erro", async () => {
  const p = await abrir({
    paginaConta: "entrar",
    respostas: [{ status: 401, body: { mensagem: "Sessão não encontrada." } }],
  });
  assert.equal(p.window.Graphos.conta.estado, "nao-autenticado");
  assert.equal(p.window.Graphos.conta.erro, null);
  assert.deepEqual(p.navegacoes, []);
});

test("fazer logout limpa a sessão local da conta e retorna ao login", async () => {
  const p = await abrir({ respostas: [
    { status: 200, body: { usuario: { id: "11", usuario: "dora" } } },
    { status: 200, body: { dados: null } },
    { status: 200, body: { mensagem: "Você saiu da conta." } },
  ] });
  await p.window.Graphos.conta.sair();
  assert.equal(p.localStorage.getItem("graphos_conta_ativa"), null);
  assert.deepEqual(p.navegacoes, [["assign", "paginas/entrar.html?saiu=1"]]);
});

test("o modo local só é ativado por escolha explícita e não vira sessão autenticada", async () => {
  const p = await abrir({
    url: "https://graphos.test/index.html?modo=local",
    respostas: [{ status: 401, body: { mensagem: "Sessão não encontrada." } }],
  });
  assert.equal(p.window.Graphos.conta.estado, "visitante");
  assert.equal(p.sessionStorage.getItem("graphos_modo_local"), "1");
  assert.deepEqual(p.navegacoes, []);
});

test("a página fica bloqueada visualmente enquanto a sessão é verificada", async () => {
  let responder;
  let chamadas = 0;
  const p = await abrir({
    aguardar: false,
    fetchMock: () => {
      if (chamadas++ === 0) return new Promise((resolve) => { responder = resolve; });
      return Promise.resolve({ ok: true, status: 200, text: async () => '{"dados":null}' });
    },
  });
  assert.equal(p.body.dataset.acessoPronto, undefined);
  responder({ ok: true, status: 200, text: async () => '{"usuario":{"id":"3","usuario":"leo"}}' });
  await p.pronto;
  assert.equal(p.body.dataset.acessoPronto, "true");
  assert.equal(p.window.Graphos.conta.estado, "autenticado");
});

test("gravação feita pela própria página ao abrir não causa recarregamento e vai para o servidor", async () => {
  const salvo = { "graphos.cavalo": "1.1" };
  const p = await abrir({
    aguardar: false,
    dadosLocais: { ...salvo, graphos_conta_ativa: "5" },
    respostas: [
      { status: 200, body: { usuario: { id: "5", usuario: "dan" } } },
      { status: 200, body: { dados: salvo } },
      { status: 200, body: { ok: true } },
    ],
  });
  p.localStorage.setItem("graphos.cavalo", "1.2"); /* o que a Home faz antes de o servidor responder */
  await p.pronto;
  await new Promise((r) => setTimeout(r, 600));
  assert.deepEqual(p.navegacoes, []);
  assert.equal(p.localStorage.getItem("graphos.cavalo"), "1.2");
  assert.deepEqual(JSON.parse(p.chamadas[2][1].body), { dados: { "graphos.cavalo": "1.2" } });
});
