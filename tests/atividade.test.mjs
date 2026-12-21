import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

/* Ofensiva (js/nucleo/atividade.js): dias seguidos calculados só a partir de dias de estudo reais. */
const ctx = vm.createContext({ console });
ctx.globalThis = ctx;
vm.runInContext(await readFile("js/nucleo/atividade.js", "utf8"), ctx);
vm.runInContext(await readFile("js/dados/jornada.js", "utf8"), ctx);
vm.runInContext(await readFile("js/nucleo/jornada.js", "utf8"), ctx);
const A = ctx.GraphosAtividade;
const J = ctx.GraphosJornada;

const dia = (a, m, d, h = 12) => new Date(a, m - 1, d, h).getTime();
const make = (mem = {}, agora = dia(2026, 12, 21)) => {
  const events = [];
  const e = A.create({
    read: (k) => mem[k] ?? null,
    write: (k, v) => { if (v === null) delete mem[k]; else mem[k] = v; return true; },
    emit: (d) => events.push(d),
    now: () => agora,
  });
  return { e, mem, events };
};
const set = (...ks) => new Set(ks);

test("ofensiva: sem nenhum dia de estudo é zero", () => {
  assert.deepEqual({ ...A.calcular(set(), "2026-12-21") }, { atual: 0, hoje: false, emRisco: false, recorde: 0, total: 0 });
});

test("ofensiva: conta dias seguidos até hoje e marca hoje", () => {
  const r = A.calcular(set("2026-12-19", "2026-12-20", "2026-12-21"), "2026-12-21");
  assert.equal(r.atual, 3); assert.equal(r.hoje, true); assert.equal(r.emRisco, false);
});

test("ofensiva: sem estudo hoje mas com ontem continua viva, em risco; com um dia de falta zera", () => {
  const viva = A.calcular(set("2026-12-19", "2026-12-20"), "2026-12-21");
  assert.equal(viva.atual, 2); assert.equal(viva.hoje, false); assert.equal(viva.emRisco, true);
  const morta = A.calcular(set("2026-12-18", "2026-12-19"), "2026-12-21");
  assert.equal(morta.atual, 0); assert.equal(morta.emRisco, false);
});

test("ofensiva: o recorde guarda a maior sequência mesmo depois de a ofensiva zerar", () => {
  const r = A.calcular(set("2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-12-20"), "2026-12-21");
  assert.equal(r.atual, 1); assert.equal(r.recorde, 4); assert.equal(r.total, 5);
});

test("ofensiva: atravessa mês, ano e horário de verão sem perder dias", () => {
  assert.equal(A.calcular(set("2026-12-31", "2027-01-01", "2027-01-02"), "2027-01-02").atual, 3);
  assert.equal(A.calcular(set("2026-02-28", "2026-03-01"), "2026-03-01").atual, 2, "fevereiro de 2026 tem 28 dias: 28/02 e 01/03 são seguidos");
  assert.equal(A.calcular(set("2024-02-28", "2024-03-01"), "2024-03-01").atual, 1, "2024 é bissexto: falta o dia 29/02");
  assert.equal(A.calcular(set("2026-02-28", "2026-03-01"), "2026-03-01").recorde, 2);
  assert.equal(A.somar("2026-03-08", 1), "2026-03-09");
  assert.equal(A.somar("2026-11-01", -1), "2026-10-31");
});

test("registrar: grava o dia de hoje uma única vez e avisa só quando o dia é novo", () => {
  const { e, mem, events } = make();
  assert.equal(e.registrar(), true);
  assert.equal(e.registrar(), false);
  assert.deepEqual(JSON.parse(mem["graphos.atividade"]), { v: 1, dias: ["2026-12-21"] });
  assert.equal(events.length, 1);
  assert.equal(e.ofensiva().atual, 1);
});

test("registrar: usa o dia local, inclusive perto da meia-noite", () => {
  const { e } = make({}, dia(2026, 12, 21, 23));
  e.registrar();
  assert.deepEqual([...e._salvos()], ["2026-12-21"]);
  const b = make({}, dia(2026, 12, 22, 0));
  b.e.registrar();
  assert.deepEqual([...b.e._salvos()], ["2026-12-22"]);
});

test("a ofensiva vira o dia sozinha: ontem estudado e hoje ainda não = em risco", () => {
  const { e, mem } = make({}, dia(2026, 12, 20));
  e.registrar();
  const amanha = make(mem, dia(2026, 12, 21));
  const o = amanha.e.ofensiva();
  assert.equal(o.atual, 1); assert.equal(o.emRisco, true);
  const depois = make(mem, dia(2026, 12, 22));
  assert.equal(depois.e.ofensiva().atual, 0);
});

test("histórico: dias de fases concluídas entram; legado, data zerada e datas inválidas não", () => {
  const done = {
    "1.1": { at: dia(2026, 12, 19), legacy: false },
    "1.2": { at: dia(2026, 12, 20), legacy: false },
    "1.3": { at: dia(2026, 12, 21), legacy: true },   /* migrada: data é a da migração */
    "1.4": { at: 1, legacy: false },                   /* sem data real */
    "1.5": { at: "ontem", legacy: false },
  };
  const { e } = make({ "graphos.jornada": JSON.stringify({ v: 3, done }) });
  assert.deepEqual([...e.dias()].sort(), ["2026-12-19", "2026-12-20"]);
});

test("histórico: ofensiva = 2 em risco quando só há 19 e 20", () => {
  const done = { "1.1": { at: dia(2026, 12, 19), legacy: false }, "1.2": { at: dia(2026, 12, 20), legacy: false } };
  const { e } = make({ "graphos.jornada": JSON.stringify({ v: 3, done }) });
  const o = e.ofensiva();
  assert.equal(o.atual, 2); assert.equal(o.emRisco, true); assert.equal(o.recorde, 2);
});

test("armazenamento corrompido ou adulterado não quebra e não inventa dias", () => {
  for (const lixo of ["{", "null", "[]", '{"v":2,"dias":["2026-12-21"]}', '{"v":1,"dias":"x"}']) {
    assert.equal(make({ "graphos.atividade": lixo }).e.ofensiva().atual, 0, lixo);
  }
  const { e } = make({ "graphos.atividade": JSON.stringify({ v: 1, dias: ["2026-12-21", "2026-13-40", "ontem", 5, null, "2026-02-30"] }) });
  assert.deepEqual([...e._salvos()], ["2026-12-21"]);
});

test("mes(): calendário com vazios no início, dia de hoje, futuro e dias estudados", () => {
  const { e } = make({ "graphos.atividade": JSON.stringify({ v: 1, dias: ["2026-12-01", "2026-12-21"] }) });
  const m = e.mes(2026, 11); /* dezembro de 2026 começa numa terça */
  assert.equal(m.slice(0, 2).every((c) => c === null), true);
  assert.equal(m.filter(Boolean).length, 31);
  const d = (n) => m.filter(Boolean).find((c) => c.dia === n);
  assert.equal(d(1).estudou, true); assert.equal(d(2).estudou, false);
  assert.equal(d(21).hoje, true); assert.equal(d(22).futuro, true); assert.equal(d(21).futuro, false);
});

test("motor da jornada: evidência real chama a atividade; modo livre, evidência repetida e fase bloqueada não", () => {
  const mem = {};
  let chamadas = 0;
  const io = (free) => ({ free, read: (k) => mem[k] ?? null, write: (k, v) => { if (v === null) delete mem[k]; else mem[k] = v; return true; }, emit() {}, activity: () => chamadas++ });
  const fase = J.PHASES[0];
  const livre = J.create(io(true));
  livre.evidence(fase.needs[0]);
  assert.equal(chamadas, 0, "modo livre não conta como estudo");
  const e = J.create(io(false));
  const bloqueada = J.PHASES.find((p) => p.requires.length);
  bloqueada.needs.forEach((n) => e.evidence(n));
  assert.equal(chamadas, 0, "evidência de fase bloqueada é descartada");
  fase.needs.forEach((n) => e.evidence(n));
  assert.ok(chamadas >= 1, "evidência de fase disponível conta");
});

test("armazenamento indisponível: registrar não quebra, a ofensiva do dia ainda funciona e persistent avisa", () => {
  const e = A.create({ read: () => { throw new Error("sem acesso"); }, write: () => false, now: () => dia(2026, 12, 21) });
  assert.equal(e.ofensiva().atual, 0);
  assert.equal(e.registrar(), true);
  assert.equal(e.persistent, false);
});
