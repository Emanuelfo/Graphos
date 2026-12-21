import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

/* Preferências (js/nucleo/preferencias.js): só aceita o que conhece e nunca quebra com dados ruins. */
const ctx = vm.createContext({ console });
ctx.globalThis = ctx;
vm.runInContext(await readFile("js/nucleo/preferencias.js", "utf8"), ctx);
const P = ctx.GraphosPreferencias;
const make = (mem = {}, ok = true) => P.create({ read: (k) => mem[k] ?? null, write: (k, v) => { if (ok) mem[k] = v; return ok; } });

test("preferências: começa desligado, grava e recarrega", () => {
  const mem = {}, p = make(mem);
  assert.equal(p.reduzirAnimacoes(), false);
  assert.equal(p.definir("reduzirAnimacoes", true), true);
  assert.equal(make(mem).reduzirAnimacoes(), true);
});

test("preferências: recusa nome desconhecido e valor que não seja booleano; lixo salvo é ignorado", () => {
  const p = make();
  assert.equal(p.definir("tema", true), false);
  for (const v of ["true", 1, null, undefined]) assert.equal(p.definir("reduzirAnimacoes", v), false);
  assert.equal(p.reduzirAnimacoes(), false);
  for (const lixo of ["{", "null", "[]", '{"v":2,"reduzirAnimacoes":true}', '{"v":1,"reduzirAnimacoes":"sim"}'])
    assert.equal(make({ "graphos.config": lixo }).reduzirAnimacoes(), false, lixo);
});

test("preferências: armazenamento que recusa gravação devolve false sem quebrar", () => {
  assert.equal(make({}, false).definir("reduzirAnimacoes", true), false);
});
