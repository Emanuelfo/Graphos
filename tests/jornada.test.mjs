import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const ctx = vm.createContext({ console });
ctx.globalThis = ctx;
vm.runInContext(await readFile("js/dados/jornada.js", "utf8"), ctx);
vm.runInContext(await readFile("js/nucleo/jornada.js", "utf8"), ctx);
const J = ctx.GraphosJornada;
const make = (mem = {}, free = false) => {
  const events = [];
  const e = J.create({
    free,
    read: (k) => mem[k] ?? null,
    write: (k, v) => { if (v === null) delete mem[k]; else mem[k] = v; return true; },
    emit: (d) => events.push(...d.events),
  });
  return { e, mem, events };
};
const ids = J.PHASES.map((p) => p.id);
const feedPhase = (e, id) => J.PHASES.find((p) => p.id === id).needs.forEach((n) => e.evidence(n));
const feedAll = (e) => ids.forEach((id) => feedPhase(e, id));
const KEY = "graphos.jornada";
const v2 = (done, extra = {}) => JSON.stringify({ v: 2, prog: {}, done: Object.fromEntries(done.map((k) => [k, { at: 1, legacy: false }])), bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, ...extra });
const OLD_ORDER = ["1.1", "1.2", "1.3", "1.4", "1.5", "2.1", "2.2", "2.3", "3.1", "3.2", "3.3", "3.4", "4.1", "4.2", "4.3", "5.1", "5.2", "5.3"];

test("estrutura: 8 seções, 50+ fases, ids n.k contínuos, cadeia única e XP máximo coerente", () => {
  assert.equal(J.WORLDS.length, 8);
  assert.ok(J.PHASES.length >= 50 && J.PHASES.length <= 60, `fases: ${J.PHASES.length}`);
  assert.equal(new Set(ids).size, ids.length);
  J.PHASES.forEach((p, k) => assert.equal(JSON.stringify(p.requires), JSON.stringify(k ? [ids[k - 1]] : []), `cadeia em ${p.id}`));
  let k = 0;
  J.WORLDS.forEach((w, wi) => {
    assert.equal(w.n, wi + 1);
    w.fases.forEach((id, j) => { assert.equal(id, `${wi + 1}.${j + 1}`, "numeração contínua"); assert.equal(ids[k++], id, "na ordem do array"); });
  });
  assert.equal(J.XP_MAX, J.PHASES.reduce((t, p) => t + p.xp, 0) + J.WORLDS.length * 50);
});

test("progressão pedagógica: pré-requisitos conceituais aparecem antes dos dependentes", () => {
  const pos = (id) => ids.indexOf(id), ph = (id) => J.PHASES.find((p) => p.id === id);
  const secOf = (id) => +id.split(".")[0];
  /* grafos e xadrez antes do grafo do cavalo; caminhos antes de Guarini; original antes das derivações; regulares antes das irregulares */
  assert.ok(secOf("1.1") < secOf("3.1") && secOf("2.2") < secOf("3.1") && secOf("3.5") < secOf("4.1"));
  assert.ok(secOf("4.6") < secOf("5.1") && secOf("5.7") < secOf("6.1") && secOf("6.8") < secOf("7.1") && secOf("7.8") < secOf("8.1"));
  /* explorar: conceito i na ordem; as fases de Guarini antigas (troca) caem nas derivações/avançados */
  const page = (pg) => J.PHASES.filter((p) => p.page === pg).map((p) => p.id);
  assert.equal(page("explorar").join(), "3.1,3.2,3.4,4.1,4.4");
  assert.equal(page("caminhos").join(), "4.3,4.5");
  assert.equal(page("troca").join(), "6.4,6.7,7.7,8.5");
  assert.ok(pos("4.3") < pos("4.4") && pos(ph("4.6").id) > pos("4.5"));
  /* nenhuma fase de Guarini (5-8) usa conceitos que só aparecem depois */
  J.PHASES.filter((p) => p.page === "licao").forEach((p) => assert.equal(p.needs.join(), "lic:" + p.id));
});

test("início: só a fase 1.1 está liberada e é a recomendada", () => {
  const { e } = make();
  assert.equal(e.next().id, "1.1");
  assert.equal(ids.filter((id) => e.status(id) === "available").length, 1);
});

test("evidência de fase bloqueada é descartada (bloqueio é lógica, não visual)", () => {
  const { e } = make();
  feedPhase(e, "3.1");
  assert.equal(e.isDone("3.1"), false);
  assert.equal(e.doneCount(), 0);
});

test("percurso completo em ordem: cada conclusão libera exatamente a próxima; XP máximo e todas as conquistas", () => {
  const { e } = make();
  ids.forEach((id, k) => {
    assert.equal(e.status(id), "available", `${id} deveria estar liberada`);
    if (k + 1 < ids.length) assert.equal(e.status(ids[k + 1]), "locked");
    feedPhase(e, id);
    assert.ok(e.isDone(id));
  });
  assert.equal(e.doneCount(), ids.length);
  assert.equal(e.xp(), J.XP_MAX);
  assert.equal(e.summary().ach, e.summary().achTotal);
});

test("XP: concessão única, bônus de seção uma vez, revisão não dá XP", () => {
  const { e, events } = make();
  const w1 = J.WORLDS[0].fases;
  w1.forEach((id) => feedPhase(e, id));
  const xp = w1.reduce((t, id) => t + J.PHASES.find((p) => p.id === id).xp, 0) + 50;
  assert.equal(e.xp(), xp);
  w1.forEach((id) => feedPhase(e, id));
  assert.equal(e.xp(), xp, "revisão não soma XP");
  assert.equal(events.filter((x) => x.type === "mundo").length, 1);
});

test("persistência: recarregar preserva tudo sem duplicar recompensas", () => {
  const a = make();
  ["1.1", "1.2", "1.3"].forEach((id) => feedPhase(a.e, id));
  const xp = a.e.xp();
  const b = make(a.mem);
  assert.equal(b.e.xp(), xp);
  assert.equal(b.e.doneCount(), 3);
  assert.equal(b.events.length, 0, "recarregar não emite anúncios");
});

test("dados inválidos ou adulterados são descartados com segurança", () => {
  for (const lixo of ["{", "[]", "null", JSON.stringify({ v: 3, done: { "9.9": { at: 1 }, "3.1": { at: 1 } } }), JSON.stringify({ v: 3, done: { "1.2": { at: 1 } } })]) {
    const { e } = make({ [KEY]: lixo });
    assert.equal(e.doneCount(), 0, `descarta: ${lixo.slice(0, 30)}`);
  }
  /* fase 3.1 sem as anteriores, mesmo com legacyRequires: só vale para progresso migrado (mig) */
  const { e } = make({ [KEY]: JSON.stringify({ v: 3, done: { "3.1": { at: 1 } } }) });
  assert.equal(e.isDone("3.1"), false);
});

test("modo livre não registra nada; reset apaga; armazenamento indisponível funciona em memória", () => {
  const f = make({}, true);
  feedPhase(f.e, "1.1");
  assert.equal(f.e.doneCount(), 0);
  const a = make();
  feedPhase(a.e, "1.1");
  a.e.reset();
  assert.equal(a.e.doneCount(), 0);
  const e = J.create({ read: () => { throw new Error("x"); }, write: () => false, emit() {} });
  feedPhase(e, "1.1");
  assert.ok(e.isDone("1.1"));
});

test("migração v2→v3: 18 fases existentes mudam de id sem perder conclusão, XP, revisões nem conquistas", () => {
  const map = { "1.1": "3.1", "1.2": "3.2", "1.3": "3.4", "1.4": "4.1", "1.5": "4.4", "2.1": "4.6", "2.2": "4.3", "2.3": "4.5", "3.1": "6.4", "3.2": "6.7", "3.3": "8.5", "3.4": "7.7", "4.1": "8.1", "4.2": "8.2", "4.3": "8.3", "5.1": "4.7", "5.2": "4.8", "5.3": "4.9" };
  OLD_ORDER.forEach((o) => assert.ok(ids.includes(map[o]) && J.PHASES.find((p) => p.id === map[o]).oldId === o));
  const bonus = { vila: true, labirinto: true, reino: true, possibilidades: true, redes: true };
  const { e, mem } = make({ [KEY]: v2(OLD_ORDER, { bonus, ach: { "primeiro-passo": 5, "mundo-vila": 6 }, reviews: { "1.1": 4 } }) });
  OLD_ORDER.forEach((o) => assert.ok(e.isDone(map[o]), `${o} → ${map[o]}`));
  assert.equal(e.doneCount(), 18);
  const fases = OLD_ORDER.reduce((t, o) => t + J.PHASES.find((p) => p.id === map[o]).xp, 0);
  assert.equal(e.xp(), Math.min(J.XP_MAX, fases + 5 * 50), "XP anterior preservado (bônus antigos contam)");
  assert.equal(e.reviews("3.1"), 4);
  assert.ok(e._state().ach["mundo-vila"] === 6, "conquista antiga intacta");
  assert.ok(mem[KEY + ".v2"], "cópia do original guardada");
  assert.equal(JSON.parse(mem[KEY]).v, 3);
  assert.equal(e.next().id, "1.1", "o estudante continua pelo começo da trilha expandida");
});

test("migração v2→v3: fases fora de ordem na regra nova continuam válidas (legacyRequires com ponto fixo)", () => {
  /* concluiu até a antiga 3.4 (→ 7.7) e a antiga 3.3 (→ 8.5, que vem DEPOIS no array) */
  const done = OLD_ORDER.slice(0, 12);
  const { e } = make({ [KEY]: v2(done) });
  assert.equal(e.doneCount(), 12);
  assert.ok(e.isDone("7.7") && e.isDone("8.5"));
  /* progresso adulterado ainda é descartado: 6.4 sem as anteriores antigas */
  const t = make({ [KEY]: v2(["3.1"]) });
  assert.equal(t.e.doneCount(), 0);
});

test("migração v2→v3: evidência parcial acompanha a fase; é idempotente", () => {
  const raw = v2(["1.1"], { prog: { "1.2": ["explorar:1"] } });
  const a = make({ [KEY]: raw });
  assert.equal(a.e._state().prog["3.2"].join(), "explorar:1");
  const b = make(a.mem);
  assert.equal(b.e.doneCount(), 1);
  assert.ok(b.e.isDone("3.1"));
});

test("migração v1→v2→v3 encadeada: progresso muito antigo chega íntegro", () => {
  const v1 = JSON.stringify({ v: 1, prog: {}, done: Object.fromEntries(["1.1", "1.2", "1.3", "1.4", "2.1"].map((k) => [k, { at: 1, legacy: false }])), bonus: {}, ach: {}, reviews: {}, legacy: false });
  const { e } = make({ [KEY]: v1 });
  /* v1: 2.1 era Distâncias (virou 1.5 na v2 → 4.4); 1.5 não existe aqui */
  assert.ok(e.isDone("3.1") && e.isDone("3.2") && e.isDone("3.4") && e.isDone("4.1"));
  assert.ok(e.doneCount() >= 4);
});
