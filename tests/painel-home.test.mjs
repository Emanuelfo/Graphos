import test from "node:test";
import assert from "node:assert/strict";
import { abrir, espera, skip } from "./helpers/app.mjs";

test("Home: painel usa as missões reais e reage ao progresso", { skip }, async () => {
  const p = await abrir("index.html");
  await espera(50);
  assert.deepEqual(p.errors, []);
  assert.match(p.texto("#painel-home-corpo"), /Não foi possível confirmar a data/);
  const M = p.w.GraphosMissoes, m = p.w.Graphos.missoes, agora = Date.parse("2026-12-23T12:00:00Z");
  m.hoje = () => M.numero(agora);
  const redesenhar = () => p.w.dispatchEvent(new p.w.Event("storage"));
  redesenhar();
  assert.equal(p.contar(".missao"), 3);
  assert.equal(p.contar(".missao--feita"), 0);
  const x = M.desafio(M.chave(M.numero(agora)));
  assert.equal(p.q(".desafio-home .botao").getAttribute("href"), "paginas/desafio.html?d=" + x.data);
  m.fase("1.1", agora); m.fase("1.2", agora);
  redesenhar();
  assert.ok(p.contar(".missao--feita") >= 1);
});
