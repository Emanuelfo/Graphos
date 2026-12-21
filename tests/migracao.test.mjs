import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

/* Dados, motor e importação do progresso na nova estrutura (etapas 1 e 2). */
const ctx = vm.createContext({ console });
ctx.globalThis = ctx;
for (const f of ["js/dados/jornada.js", "js/nucleo/jornada.js", "js/nucleo/importacao.js"]) vm.runInContext(await readFile(f, "utf8"), ctx);
const J = ctx.GraphosJornada, D = ctx.GraphosJornadaDados, I = ctx.GraphosImportacao;
const KEY = "graphos.jornada";
const memIo = (mem) => ({ read: (k) => mem[k] ?? null, write: (k, v) => { if (v === null) delete mem[k]; else mem[k] = v; return true; }, emit() {} });
const v2 = (ids) => JSON.stringify({ v: 2, prog: {}, done: Object.fromEntries(ids.map((k) => [k, { at: 1, legacy: false }])), bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false });

test("dados: 8 seções, 54 fases, 3.900 XP de fases e XP máximo 4.300; o motor lê os mesmos dados", () => {
  assert.equal(D.WORLDS.length, 8);
  assert.equal(D.PHASES.length, 54);
  assert.equal(D.PHASES.reduce((t, p) => t + p.xp, 0), 3900);
  assert.equal(D.XP_MAX, 3900 + 8 * 50);
  assert.equal(J.PHASES, D.PHASES);
  assert.equal(D.WORLDS.map((w) => w.fases.length).join(), "5,5,5,9,7,8,8,7");
  assert.equal(D.WORLDS[6].nome, "Derivações irregulares de Guarini");
});

test("dados: nenhuma fase some na separação (ids n.k contínuos e cadeia única)", () => {
  D.PHASES.forEach((p, k) => assert.equal(JSON.stringify(p.requires), JSON.stringify(k ? [D.PHASES[k - 1].id] : [])));
});

test("migração v2: progresso antigo é migrado, o original é preservado (.v2) e há cópia de segurança (.copia)", () => {
  const original = v2(["1.1", "1.2", "1.3", "1.4", "1.5"]); /* cadeia válida da versão 2 (ids antigos) */
  const mem = { [KEY]: original };
  const e = J.create(memIo(mem));
  assert.equal(mem[KEY + ".v2"], original, "cópia byte a byte do v2");
  assert.equal(mem[KEY + ".copia"], original, "cópia de segurança do que foi lido");
  assert.equal(JSON.parse(mem[KEY]).v, 3);
  /* 1.1→3.1, 1.2→3.2, 1.3→3.4, 1.4→4.1, 1.5→4.4 (tabela OLD_TO_NEW, inalterada) */
  for (const id of ["3.1", "3.2", "3.4", "4.1", "4.4"]) assert.ok(e.isDone(id), `fase ${id} migrada`);
  assert.equal(e.doneCount(), 5);
});

test("cópia de segurança nunca é sobrescrita por leituras posteriores", () => {
  const mem = { [KEY]: v2(["1.1"]) };
  J.create(memIo(mem));
  const primeira = mem[KEY + ".copia"];
  J.create(memIo(mem)); /* segunda abertura lê o v3 já migrado */
  assert.equal(mem[KEY + ".copia"], primeira);
});

test("sem progresso salvo, nada é criado no armazenamento", () => {
  const mem = {};
  J.create(memIo(mem));
  assert.deepEqual(Object.keys(mem), []);
});

test("importação: valida o envelope e rejeita arquivos estranhos ou corrompidos", () => {
  assert.equal(I.validar("não é json").ok, false);
  assert.equal(I.validar(JSON.stringify({ app: "outro", formato: 1, dados: {} })).ok, false);
  assert.equal(I.validar(JSON.stringify({ app: "graphos", formato: 1, dados: { [KEY]: "{quebrado" } })).ok, false);
  assert.equal(I.validar(JSON.stringify({ app: "graphos", formato: 1, dados: {} })).ok, false, "sem progresso da trilha");
});

test("importação: exporta de um navegador e importa em outro, passando pela migração do motor", () => {
  const origem = { [KEY]: v2(["1.1", "1.2"]), "graphos.theme": "light" };
  const texto = I.exportar(memIo(origem), 123);
  assert.ok(!texto.includes("graphos.theme"), "preferências visuais não vão no arquivo");
  const destino = {};
  const r = I.importar(memIo(destino), texto);
  assert.equal(r.ok, true);
  const e = J.create(memIo(destino));
  assert.ok(e.isDone("3.1") && e.isDone("3.2"));
  assert.equal(destino[KEY + ".v2"], origem[KEY]);
});

test("importação: não sobrescreve progresso existente sem confirmação e guarda cópia quando confirmada", () => {
  const texto = I.exportar(memIo({ [KEY]: v2(["1.1"]) }));
  const atual = JSON.stringify({ v: 3, prog: {}, done: { "1.1": { at: 5, legacy: false }, "1.2": { at: 6, legacy: false } }, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false });
  const mem = { [KEY]: atual };
  const r1 = I.importar(memIo(mem), texto);
  assert.equal(r1.ok, false);
  assert.equal(r1.precisaConfirmar, true);
  assert.equal(mem[KEY], atual, "nada mudou");
  const r2 = I.importar(memIo(mem), texto, { substituir: true });
  assert.equal(r2.ok, true);
  assert.equal(mem[KEY + ".antes-da-importacao"], atual, "o progresso anterior ficou guardado");
});

test("importação: armazenamento que recusa gravação devolve erro claro", () => {
  const texto = I.exportar(memIo({ [KEY]: v2(["1.1"]) }));
  const r = I.importar({ read: () => null, write: () => false }, texto);
  assert.equal(r.ok, false);
  assert.match(r.erro, /armazenamento/);
});

test("ferramenta de exportação do site antigo gera um arquivo que a nova versão aceita", async () => {
  const html = await readFile("ferramentas/exportar-progresso.html", "utf8");
  const js = html.match(/<script>([\s\S]*)<\/script>/)[1].split("document.getElementById")[0];
  const mem = { [KEY]: v2(["1.1", "1.2"]), "graphos.theme": "light" };
  const sandbox = vm.createContext({ localStorage: { getItem: (k) => mem[k] ?? null } });
  vm.runInContext(js, sandbox);
  const arquivo = sandbox.gerar();
  const v = I.validar(arquivo);
  assert.equal(v.ok, true);
  assert.equal(v.dados[KEY], mem[KEY]);
  assert.ok(!("graphos.theme" in v.dados));
});
