import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import vm from "node:vm";
import { abrir, skip } from "./helpers/app.mjs";

/* Economia de GCoins (js/nucleo/economia.js + js/dados/economia.js): fases, seções, trilha completa e marcos de ofensiva,
   sempre pagos uma única vez, a partir do progresso real, via Graphos.carteira.creditar. */
const ctx = vm.createContext({ console });
ctx.globalThis = ctx;
for (const f of ["nucleo/atividade.js", "nucleo/carteira.js", "dados/jornada.js", "nucleo/jornada.js", "dados/economia.js", "nucleo/economia.js"])
  vm.runInContext(await readFile("js/" + f, "utf8"), ctx);
const { GraphosAtividade: A, GraphosCarteira: C, GraphosJornada: J, GraphosEconomia: E, GraphosEconomiaDados: D } = ctx;
const { WORLDS, PHASES } = J;
const R = D.RECOMPENSAS;
const MARCOS = Object.keys(R.ofensiva).map(Number).sort((a, b) => a - b);
const SOMA_OFENSIVA = Object.values(R.ofensiva).reduce((t, v) => t + v, 0);
const dia = (n) => new Date(2026, 0, 1 + n, 12).getTime();

/* Monta o sistema completo (atividade, carteira, jornada, economia) sobre um armazenamento em memória. Os eventos de
   cada módulo disparam a conciliação, como no navegador. */
function montar(mem = {}, { free = false, config = R, inicio = 0 } = {}) {
  const rel = { n: inicio };
  const io = (extra = {}) => ({ read: (k) => mem[k] ?? null, write: (k, v) => { if (v === null) delete mem[k]; else mem[k] = v; return true; }, now: () => dia(rel.n), ...extra });
  let eco;
  const quando = () => eco && eco.conciliar();
  const atividade = A.create(io({ emit: quando }));
  const carteira = C.create(io({ emit() {} }));
  const jornada = J.create(io({ free, emit: quando, activity: () => atividade.registrar() }));
  eco = E.create({ carteira, jornada, atividade, config });
  const concluir = (p) => p.needs.forEach((n) => jornada.evidence(n));
  return { mem, rel, atividade, carteira, jornada, eco, concluir,
           fases: (n) => PHASES.slice(0, n).forEach(concluir),
           saldo: () => carteira.saldo(), chaves: () => [...carteira.historico()].map((x) => x.chave).sort() };
}

test("tabela de recompensas: exatamente a proposta, imutável e sem compra com dinheiro real", () => {
  assert.equal(R.fase, 10); assert.equal(R.secao, 30); assert.equal(R.mundo, 100);
  assert.deepEqual({ ...R.ofensiva }, { 3: 15, 7: 40, 14: 75, 30: 200, 60: 350, 100: 600, 365: 2000 });
  assert.equal(Object.isFrozen(R) && Object.isFrozen(R.ofensiva), true);
  assert.equal(D.COMPRA_COM_DINHEIRO_REAL, false);
});

test("fase: concluir credita 10 GCoins, com chave e motivo, e não credita antes de concluir", () => {
  const m = montar();
  assert.equal(m.saldo(), 0);
  const p = PHASES[0];
  p.needs.slice(0, -1).forEach((n) => m.jornada.evidence(n));
  assert.equal(m.saldo(), 0, "evidência parcial não paga");
  m.jornada.evidence(p.needs[p.needs.length - 1]);
  assert.equal(m.saldo(), 10);
  const [x] = m.carteira.historico();
  assert.equal(x.chave, "fase:" + p.id); assert.equal(x.valor, 10); assert.equal(x.tipo, "credito");
  assert.match(x.motivo, new RegExp("^Fase concluída: " + p.nome));
});

test("seção: o bônus de 30 só chega ao concluir a última fase da seção", () => {
  const w = WORLDS[0], m = montar();
  w.fases.slice(0, -1).forEach((id) => m.concluir(J.PHASES.find((p) => p.id === id)));
  assert.equal(m.saldo(), (w.fases.length - 1) * 10);
  assert.ok(!m.chaves().includes("secao:" + w.id));
  m.concluir(J.PHASES.find((p) => p.id === w.fases[w.fases.length - 1]));
  assert.equal(m.saldo(), w.fases.length * 10 + 30);
  assert.ok(m.chaves().includes("secao:" + w.id));
});

test("mundo: o bônus de 100 só chega com a trilha completa, e uma única vez", () => {
  const m = montar();
  m.fases(PHASES.length - 1);
  assert.ok(!m.chaves().includes("mundo:trilha"));
  assert.equal(m.saldo(), (PHASES.length - 1) * 10 + (WORLDS.length - 1) * 30);
  m.concluir(PHASES[PHASES.length - 1]);
  assert.equal(m.saldo(), PHASES.length * 10 + WORLDS.length * 30 + 100);
  assert.equal(m.chaves().filter((k) => k === "mundo:trilha").length, 1);
});

test("ofensiva: cada marco paga o valor da tabela no dia exato em que é alcançado", () => {
  const m = montar();
  let esperado = 0;
  for (let d = 1; d <= 365; d++) {
    m.rel.n = d;
    m.atividade.registrar();
    if (R.ofensiva[d]) esperado += R.ofensiva[d];
    assert.equal(m.saldo(), esperado, `dia ${d}`);
  }
  assert.equal(esperado, SOMA_OFENSIVA);
  assert.deepEqual(m.chaves(), MARCOS.map((n) => "ofensiva:" + n).sort());
});

test("ofensiva: um dia de estudo real (evidência numa fase) conta, e pular dias zera a sequência sem pagar marcos", () => {
  const m = montar();
  for (let d = 0; d < 2; d++) { m.rel.n = d; m.concluir(PHASES[d]); }
  assert.equal(m.atividade.ofensiva().atual, 2);
  assert.ok(!m.chaves().some((k) => k.startsWith("ofensiva:")));
  m.rel.n = 5; m.concluir(PHASES[2]);
  assert.equal(m.atividade.ofensiva().atual, 1);
  assert.ok(!m.chaves().some((k) => k.startsWith("ofensiva:")));
});

test("idempotência: conciliar de novo, recarregar e reconstruir tudo do armazenamento não repete nenhum crédito", () => {
  const m = montar();
  m.fases(PHASES.length);
  for (let d = 1; d <= 100; d++) { m.rel.n = d; m.atividade.registrar(); }
  const saldo = m.saldo(), n = m.carteira.historico().length;
  for (let i = 0; i < 5; i++) assert.deepEqual([...m.eco.conciliar()], []);
  const outra = montar(m.mem, { inicio: 100 });
  assert.deepEqual([...outra.eco.conciliar()], []);
  assert.equal(outra.saldo(), saldo); assert.equal(outra.carteira.historico().length, n);
});

test("o mesmo crédito não entra duas vezes nem direto pela carteira (chave repetida é recusada)", () => {
  const m = montar();
  m.concluir(PHASES[0]);
  assert.equal(m.carteira.creditar({ valor: 10, motivo: "de novo", chave: "fase:" + PHASES[0].id }).erro, "duplicado");
  assert.equal(m.saldo(), 10);
});

test("repetir fases não gera moedas: nem revisando, nem refazendo o progresso do zero", () => {
  const m = montar();
  m.fases(8);
  const saldo = m.saldo(), n = m.carteira.historico().length;
  for (const p of PHASES.slice(0, 8)) p.needs.forEach((e) => assert.equal(m.jornada.evidence(e).some((x) => x.type === "revisao"), true));
  assert.equal(m.saldo(), saldo, "revisões não pagam");
  m.jornada.reset();                       /* apaga a jornada, não a carteira */
  m.fases(8);                              /* refaz as mesmas fases */
  assert.equal(m.saldo(), saldo, "refazer depois de reiniciar não paga de novo");
  assert.equal(m.carteira.historico().length, n);
});

test("perder a ofensiva não retira moedas nem repaga marcos já recebidos", () => {
  const m = montar();
  for (let d = 1; d <= 7; d++) { m.rel.n = d; m.atividade.registrar(); }
  assert.equal(m.saldo(), 15 + 40);
  m.rel.n = 20;                            /* 13 dias sem estudar */
  assert.equal(m.atividade.ofensiva().atual, 0);
  m.eco.conciliar();
  assert.equal(m.saldo(), 55, "o saldo continua igual");
  for (let d = 21; d <= 23; d++) { m.rel.n = d; m.atividade.registrar(); }
  assert.equal(m.atividade.ofensiva().atual, 3);
  assert.equal(m.saldo(), 55, "reatingir o marco de 3 dias não paga outra vez");
  assert.equal(m.chaves().filter((k) => k === "ofensiva:3").length, 1);
});

test("perder o progresso da jornada também não retira moedas", () => {
  const m = montar();
  m.fases(6);
  const saldo = m.saldo();
  m.jornada.reset();
  m.eco.conciliar();
  assert.equal(m.saldo(), saldo);
});

test("integridade: saldo = soma do extrato, só créditos com chave única, valores da tabela e persistência fiel", () => {
  const m = montar();
  m.fases(PHASES.length);
  for (let d = 1; d <= 365; d++) { m.rel.n = d; m.atividade.registrar(); }
  const tx = [...m.carteira.historico()];
  const esperado = PHASES.length * R.fase + WORLDS.length * R.secao + R.mundo + SOMA_OFENSIVA;
  assert.equal(m.saldo(), esperado);
  assert.equal(tx.reduce((t, x) => t + x.valor, 0), esperado);
  assert.equal(tx.length, PHASES.length + WORLDS.length + 1 + MARCOS.length);
  assert.ok(tx.every((x) => x.tipo === "credito" && Number.isSafeInteger(x.valor) && x.valor > 0 && x.chave && x.motivo));
  assert.equal(new Set(tx.map((x) => x.chave)).size, tx.length, "chaves únicas");
  const valores = { fase: R.fase, secao: R.secao, mundo: R.mundo };
  tx.forEach((x) => {
    const [tipo, id] = x.chave.split(":");
    assert.equal(x.valor, tipo === "ofensiva" ? R.ofensiva[id] : valores[tipo], x.chave);
  });
  const relido = C.create({ read: (k) => m.mem[k] ?? null, write: () => true, emit() {}, now: () => 1 });
  assert.equal(relido.saldo(), esperado, "o extrato salvo reproduz exatamente o saldo");
  assert.ok(!("saldo" in JSON.parse(m.mem["graphos.carteira"])), "o saldo não é gravado, só o extrato");
});

test("progresso que já existia antes da economia é pago uma única vez ao conciliar", () => {
  const done = { [PHASES[0].id]: { at: dia(-3), legacy: false }, [PHASES[1].id]: { at: dia(-2), legacy: false } };
  const mem = { "graphos.jornada": JSON.stringify({ v: 3, prog: {}, done, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false }) };
  const a = montar(mem);
  assert.deepEqual([...a.eco.conciliar().map((x) => x.chave)].sort(), ["fase:1.1", "fase:1.2"]);
  assert.equal(a.saldo(), 20);
  assert.equal(montar(mem).eco.conciliar().length, 0);
});

test("modo livre: nenhuma moeda é concedida", () => {
  const done = { [PHASES[0].id]: { at: dia(-1), legacy: false } };
  const mem = { "graphos.jornada": JSON.stringify({ v: 3, prog: {}, done, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false }) };
  const m = montar(mem, { free: true });
  assert.deepEqual([...m.eco.conciliar()], []);
  PHASES[1].needs.forEach((n) => m.jornada.evidence(n));
  assert.equal(m.saldo(), 0);
});

test("configuração única: mudar os valores muda a economia; valores inválidos desativam a recompensa", () => {
  const m = montar({}, { config: { fase: 7, secao: 0, mundo: 1, ofensiva: { 2: 5 } } });
  m.fases(WORLDS[0].fases.length);
  assert.equal(m.saldo(), WORLDS[0].fases.length * 7, "seção desativada (0)");
  for (let d = 1; d <= 2; d++) { m.rel.n = d; m.atividade.registrar(); }
  assert.equal(m.saldo(), WORLDS[0].fases.length * 7 + 5);
  const n = E.normalizar({ fase: -1, secao: "30", mundo: 1.5, ofensiva: { x: 5, 0: 5, 3: -2, 7: 40 } });
  assert.deepEqual({ fase: n.fase, secao: n.secao, mundo: n.mundo }, { fase: 0, secao: 0, mundo: 0 });
  assert.deepEqual([...n.marcos.map((x) => [...x])], [[7, 40]]);
  assert.deepEqual([...E.normalizar(undefined).marcos], []);
});

test("sem compra com dinheiro real: só a economia chama creditar, ninguém chama debitar e não há meio de pagamento", async () => {
  const lista = async (d) => (await readdir(d, { withFileTypes: true })).flatMap((e) => (e.isDirectory() ? [] : [`${d}/${e.name}`])).filter((f) => f.endsWith(".js"));
  const arquivos = [...(await lista("js")), ...(await lista("js/nucleo")), ...(await lista("js/ui")), ...(await lista("js/dados")), ...(await lista("js/paginas"))];
  const chamam = [], debitam = [];
  for (const f of arquivos) {
    const src = (await readFile(f, "utf8")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    if (/\.creditar\s*\(/.test(src) || /carteira\.creditar|\bcreditar:\s*\(/.test(src)) chamam.push(f);
    if (/\.debitar\s*\(/.test(src)) debitam.push(f);
    assert.doesNotMatch(src, /stripe|paypal|checkout|mercadopago|pagseguro/i, f);
  }
  assert.deepEqual(chamam.filter((f) => f !== "js/nucleo/carteira.js"), ["js/nucleo/economia.js"]);
  assert.deepEqual(debitam, []);
});

test("páginas: toda página com o motor da jornada carrega a economia depois dele, e só elas", async () => {
  const pg = ["index.html", ...(await readdir("paginas")).filter((f) => f.endsWith(".html")).map((f) => "paginas/" + f), ...(await readdir("paginas/fases")).filter((f) => f.endsWith(".html")).map((f) => "paginas/fases/" + f)];
  let com = 0;
  for (const f of pg) {
    const s = await readFile(f, "utf8");
    const ordem = ["nucleo/atividade.js", "nucleo/carteira.js", "nucleo/jornada.js", "dados/economia.js", "nucleo/economia.js"].map((x) => s.indexOf(x));
    if (s.includes("nucleo/jornada.js")) { com++; assert.ok(ordem.every((i) => i > 0) && ordem.every((v, i) => !i || v > ordem[i - 1]), f); }
    else assert.ok(!s.includes("nucleo/economia.js"), f);
  }
  assert.equal(com, 13);
});

test("navegador: GCoins entram ao concluir uma fase de verdade e a barra mostra o saldo, antes e depois de recarregar", { skip }, async () => {
  const done = { [PHASES[0].id]: { at: dia(-1), legacy: false } };
  const p = await abrir("index.html", { raw: JSON.stringify({ v: 3, prog: {}, done, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false }) });
  assert.equal(p.texto("#barra-gcoins"), "10", "progresso anterior pago na abertura");
  const J2 = p.w.Graphos.jornada;
  J2.next().needs.forEach((n) => J2.evidence(n));
  assert.equal(p.texto("#barra-gcoins"), "20", "nova fase paga na hora, com a barra atualizada");
  assert.equal(p.w.Graphos.carteira.historico().map((x) => x.chave).join(","), "fase:1.2,fase:1.1");
  assert.equal(p.w.Graphos.economia.conciliar().length, 0);
  await p.fim();
});
