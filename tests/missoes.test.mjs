import test from "node:test";
import assert from "node:assert/strict";
await import("../public/js/dados/missoes.js");
await import("../public/js/nucleo/missoes.js");
const M = globalThis.GraphosMissoes;
const em = (k, h = 12) => Date.parse(`${k}T${String(h).padStart(2, "0")}:00:00-03:00`);
function novo(inicio) {
  const dados = {}, pagos = new Map(), r = { t: inicio };
  const io = { read: (k) => dados[k], write: (k, v) => { dados[k] = v; } };
  const criar = () => M.create({ io, relogio: () => r.t, premiar: (k, tipo) => { if (!pagos.has(k)) pagos.set(k, tipo); } });
  return { r, pagos, criar, m: criar() };
}
test("desafio determinístico, com resposta inteira nos 30 e ciclo após 30 dias", () => {
  const i = M.deChave("2026-12-01");
  for (let n = 0; n < 30; n++) assert.ok(Number.isInteger(M.desafio(M.chave(i + n)).resposta), "desafio " + n);
  assert.deepEqual(M.desafio("2026-12-05"), M.desafio("2026-12-05"));
  assert.equal(M.desafio("2026-12-31").pergunta, M.desafio("2026-12-01").pergunta);
  const um = M.desafio("2026-12-01"); // anel 3×3 sem o centro: 8 arestas
  assert.equal(um.resposta, 8);
  assert.equal(M.desafio("2026-11-30"), null);
});
test("virada do dia e da semana no fuso de Brasília", () => {
  assert.equal(M.chave(M.numero(Date.parse("2026-12-22T02:59:00Z"))), "2026-12-21");
  assert.equal(M.chave(M.numero(Date.parse("2026-12-22T03:00:00Z"))), "2026-12-22");
  assert.equal(M.chave(M.segunda(M.semana(M.deChave("2026-12-27")))), "2026-12-21");
  assert.equal(M.chave(M.segunda(M.semana(M.deChave("2026-12-28")))), "2026-12-28");
});
test("revisões contam, progresso persiste e nada é pago duas vezes", () => {
  const a = novo(em("2026-12-28")); // semana da missão, diárias do dia
  for (let d = 28; d <= 31; d++) { a.r.t = em(`2026-12-${d}`); ["1.1", "1.2", "1.3", "1.1"].forEach((f) => a.m.fase(f)); }
  const n = a.m.hoje(), s = a.criar().estado();
  assert.equal(a.m.progressoDia(s, n, "atividades"), 3);
  assert.equal(a.m.progressoSemana(s, M.semana(n), "atividades"), 12);
  const antes = a.pagos.size;
  a.criar().fase("1.1");
  assert.equal(a.pagos.size, antes);
  assert.equal(a.m.progressoDia(s, n + 1, "atividades"), 0);
});
test("desafio paga só no dia; anterior vira prática; futuro é recusado", () => {
  const a = novo(em("2026-12-22"));
  const r = M.desafio("2026-12-22").resposta;
  assert.equal(a.m.responder("2026-12-22", r + 1).certo, false);
  a.m.responder("2026-12-22", r); a.m.responder("2026-12-22", r);
  a.m.responder("2026-12-21", M.desafio("2026-12-21").resposta);
  assert.deepEqual([...a.pagos.keys()].filter((k) => k.startsWith("desafio:")), ["desafio:2026-12-22"]);
  assert.equal(a.m.estado().des["2026-12-21"].ok, "pratica");
  assert.equal(a.m.responder("2026-12-23", 0).erro, "indisponivel");
});
test("sem data confiável: nada é registrado nem pago", () => {
  const a = novo(null);
  assert.equal(a.m.fase("1.1"), false);
  assert.equal(a.m.responder("2026-12-22", M.desafio("2026-12-22").resposta).semData, true);
  assert.equal(a.pagos.size, 0);
  assert.equal(a.m.estado().des["2026-12-22"], undefined);
});
