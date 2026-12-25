/* Ranking: regras e rota HTTP com repositório em memória (não precisa de banco). */
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { resumir, classificar, atualizar } from "../../src/services/rankingService.js";
import { rotasRanking } from "../../src/routes/rankingRoutes.js";
import { hashToken } from "../../src/services/session.js";
import { memoria } from "./memoria.js";

const AGORA = new Date("2026-06-10T15:00:00Z"); /* 10/06 ao meio-dia em Brasília */
const jornada = (ids, at = 0, extra = {}) => JSON.stringify({ v: 3, done: Object.fromEntries(ids.map((i) => [i, { at, ...extra }])) });
const atividade = (...d) => JSON.stringify({ v: 1, dias: d });
const linha = (usuario_id, fases, ofensiva = 0, ultimo_dia = "2026-06-10") => ({ usuario_id, usuario: "u" + usuario_id, fases, ofensiva, ultimo_dia });

test("ordena por fases e depois pela ofensiva", () => {
  const r = classificar([linha(1, 1, 30), linha(2, 3, 0), linha(3, 3, 5)], null, AGORA);
  assert.deepEqual(r.top.map((l) => l.usuario), ["u3", "u2", "u1"]);
  assert.deepEqual(r.top.map((l) => l.posicao), [1, 2, 3]);
});

test("empate total: a conta mais antiga (id menor, comparado como número) fica à frente", () => {
  const r = classificar([linha("10", 2, 1), linha("9", 2, 1)], null, AGORA);
  assert.deepEqual(r.top.map((l) => l.usuario), ["u9", "u10"]);
});

test("ofensiva vencida vale zero e não desempata; a de ontem continua valendo", () => {
  const r = classificar([linha(1, 2, 90, "2026-06-08"), linha(2, 2, 1, "2026-06-09")], null, AGORA);
  assert.deepEqual(r.top.map((l) => [l.usuario, l.ofensiva]), [["u2", 1], ["u1", 0]]);
});

test("zero fases não aparece nem tem posição", () => {
  const r = classificar([linha(1, 0, 10), linha(2, 1)], 1, AGORA);
  assert.deepEqual(r.top.map((l) => l.usuario), ["u2"]);
  assert.equal(r.voce, null);
});

test("fora dos 50 primeiros: lista tem 50 e a posição do logado vem à parte", () => {
  const linhas = Array.from({ length: 60 }, (_, i) => linha(i + 1, i < 59 ? 2 : 1));
  const r = classificar(linhas, 60, AGORA);
  assert.equal(r.top.length, 50);
  assert.equal(r.top.some((l) => l.voce), false);
  assert.equal(r.voce.posicao, 60);
});

test("resumir: conta fases válidas e a sequência de dias", () => {
  const r = resumir({ "graphos.jornada": jornada(["1.1", "1.2"]), "graphos.atividade": atividade("2026-06-08", "2026-06-09", "2026-06-10") }, AGORA);
  assert.deepEqual(r, { fases: 2, ofensiva: 3, ultimo_dia: "2026-06-10" });
});

test("resumir: data de fase concluída conta no dia de Brasília", () => {
  const r = resumir({ "graphos.jornada": jornada(["1.1"], Date.parse("2026-06-10T01:00:00Z")) }, AGORA);
  assert.equal(r.ultimo_dia, "2026-06-09");
});

test("resumir: ignora fase inexistente ou fora de ordem, datas futuras, antigas e inválidas", () => {
  const r = resumir({
    "graphos.jornada": jornada(["1.1", "1.3", "99.9"]),
    "graphos.atividade": atividade("2030-01-01", "2025-12-31", "2026-02-30", "lixo", 7, null),
  }, AGORA);
  assert.deepEqual(r, { fases: 1, ofensiva: 0, ultimo_dia: null });
});

test("resumir: estado malformado vale zero sem lançar erro", () => {
  for (const dados of [null, {}, { "graphos.jornada": "{", "graphos.atividade": "null" }, { "graphos.jornada": "[1]" }, { "graphos.jornada": jornada(["1.1"], 1e300) }])
    assert.equal(resumir(dados, AGORA).ofensiva, 0);
});

test("atualizar: processa vários lotes uma vez só e depois apenas quem mudou", async () => {
  const repo = memoria();
  for (let i = 1; i <= 120; i++) repo.estados.set(i, { dados: { "graphos.jornada": jornada(["1.1"]) }, base: "a" });
  let gravacoes = 0;
  const original = repo.salvarRanking;
  repo.salvarRanking = async (r) => { gravacoes++; return original(r); };
  await atualizar(repo, AGORA);
  await atualizar(repo, AGORA);
  assert.equal(gravacoes, 120);
  repo.estados.set(7, { dados: {}, base: "b" });
  await atualizar(repo, AGORA);
  assert.equal(gravacoes, 121);
  assert.equal(repo.ranking.get(7).fases, 0);
});

test("GET /api/ranking: visitante vê a lista sem posição; logado é destacado; nada privado sai", async (t) => {
  const repo = memoria();
  const ana = await repo.criarUsuario({ nome_usuario: "ana", email: "ana@ex.com", senha_hash: "segredo-hash" });
  repo.estados.set(ana.id, { dados: { "graphos.jornada": jornada(["1.1"]), "graphos.projeto": "segredo-projeto" }, base: "a" });
  await repo.criarSessao({ token_hash: hashToken("tok"), usuario_id: ana.id, expira_em: new Date(Date.now() + 60000) });
  const app = express().use("/api/ranking", rotasRanking({ config: { cookie: { nome: "graphos_sessao" } }, repo }));
  const servidor = app.listen(0);
  t.after(() => servidor.close());
  const pedir = async (cookie) => {
    const r = await fetch(`http://127.0.0.1:${servidor.address().port}/api/ranking`, { headers: cookie ? { Cookie: cookie } : {} });
    assert.equal(r.status, 200);
    return r.json();
  };

  const visitante = await pedir();
  assert.equal(visitante.voce, null);
  assert.equal(visitante.top[0].voce, false);

  const logada = await pedir("graphos_sessao=tok");
  assert.equal(logada.voce.posicao, 1);
  assert.deepEqual(Object.keys(logada).sort(), ["top", "voce"]);
  for (const l of [...logada.top, logada.voce, ...visitante.top])
    assert.deepEqual(Object.keys(l).sort(), ["fases", "ofensiva", "posicao", "usuario", "voce"]);
  assert.doesNotMatch(JSON.stringify([visitante, logada]), /ex\.com|segredo|graphos\./);

  assert.equal((await pedir("graphos_sessao=invalido")).voce, null);
});
