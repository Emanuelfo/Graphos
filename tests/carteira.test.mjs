import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

/* Carteira de GCoins (js/nucleo/carteira.js): o saldo é sempre a soma do extrato. */
const ctx = vm.createContext({ console });
ctx.globalThis = ctx;
vm.runInContext(await readFile("js/nucleo/carteira.js", "utf8"), ctx);
const C = ctx.GraphosCarteira;
const KEY = "graphos.carteira";
const make = (mem = {}, agora = 1_700_000_000_000) => {
  let t = agora;
  const events = [];
  const w = C.create({
    read: (k) => mem[k] ?? null,
    write: (k, v) => { if (v === null) delete mem[k]; else mem[k] = v; return true; },
    emit: (d) => events.push(d),
    now: () => t++,
  });
  return { w, mem, events };
};

test("carteira nova: saldo zero, extrato vazio, nada gravado", () => {
  const { w, mem } = make();
  assert.equal(w.saldo(), 0);
  assert.deepEqual([...w.historico()], []);
  assert.equal(mem[KEY], undefined);
});

test("crédito e débito mudam o saldo e entram no extrato, do mais recente para o mais antigo", () => {
  const { w, events } = make();
  assert.equal(w.creditar({ valor: 850, motivo: "Fase concluída" }).ok, true);
  assert.equal(w.debitar({ valor: 100, motivo: "Item da loja" }).ok, true);
  assert.equal(w.saldo(), 750);
  assert.deepEqual([...w.historico()].map((x) => [x.tipo, x.valor]), [["debito", 100], ["credito", 850]]);
  assert.equal(events.length, 2);
});

test("recusa valor inválido, motivo vazio e débito maior que o saldo (nunca fica negativo)", () => {
  const { w } = make();
  for (const valor of [0, -5, 1.5, NaN, "10", null, undefined, Infinity])
    assert.equal(w.creditar({ valor, motivo: "x" }).ok, false, String(valor));
  assert.equal(w.creditar({ valor: 10, motivo: "  " }).erro, "motivo-obrigatorio");
  w.creditar({ valor: 50, motivo: "x" });
  assert.equal(w.debitar({ valor: 51, motivo: "y" }).erro, "saldo-insuficiente");
  assert.equal(w.saldo(), 50);
});

test("chave torna o crédito idempotente, inclusive depois de recarregar", () => {
  const { w, mem } = make();
  assert.equal(w.creditar({ valor: 20, motivo: "Fase 1.1", chave: "fase:1.1" }).ok, true);
  assert.equal(w.creditar({ valor: 20, motivo: "Fase 1.1", chave: "fase:1.1" }).erro, "duplicado");
  assert.equal(make(mem).w.creditar({ valor: 20, motivo: "Fase 1.1", chave: "fase:1.1" }).erro, "duplicado");
  assert.equal(w.saldo(), 20);
});

test("persistência: outra carteira lendo o mesmo armazenamento vê o mesmo saldo", () => {
  const { w, mem } = make();
  w.creditar({ valor: 300, motivo: "a" });
  w.debitar({ valor: 120, motivo: "b" });
  assert.equal(make(mem).w.saldo(), 180);
});

test("o saldo não é confiado ao armazenamento: campo 'saldo' falso e lixo são ignorados", () => {
  const forjado = JSON.stringify({ v: 1, saldo: 999999, tx: [{ t: 5, tipo: "credito", valor: 10, motivo: "ok" }] });
  assert.equal(make({ [KEY]: forjado }).w.saldo(), 10);
  for (const lixo of ["{", "null", "[]", '{"v":9,"tx":[]}', '{"v":1,"tx":"x"}'])
    assert.equal(make({ [KEY]: lixo }).w.saldo(), 0, lixo);
});

test("transações incoerentes são descartadas (valor inválido, tipo estranho, débito que estouraria o saldo, chave repetida)", () => {
  const tx = [
    { t: 1, tipo: "credito", valor: 100, motivo: "a", chave: "k" },
    { t: 2, tipo: "credito", valor: 100, motivo: "dup", chave: "k" },
    { t: 3, tipo: "debito", valor: 500, motivo: "estoura" },
    { t: 4, tipo: "presente", valor: 50, motivo: "tipo" },
    { t: 5, tipo: "credito", valor: -7, motivo: "neg" },
    { t: 6, tipo: "credito", valor: 2.5, motivo: "frac" },
    { t: 7, tipo: "debito", valor: 30, motivo: "b" },
  ];
  const { w } = make({ [KEY]: JSON.stringify({ v: 1, tx }) });
  assert.equal(w.saldo(), 70);
  assert.equal(w.historico().length, 2);
});

test("extrato muito longo é compactado sem mudar o saldo", () => {
  const { w } = make();
  for (let i = 0; i < 2100; i++) w.creditar({ valor: 3, motivo: "m" + i });
  assert.equal(w.saldo(), 6300);
  assert.ok(w.historico().length <= 2001);
  assert.equal(w.historico()[0].motivo, "m2099");
});
