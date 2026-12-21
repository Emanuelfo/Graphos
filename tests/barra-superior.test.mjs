import test from "node:test";
import assert from "node:assert/strict";
import { readdir, access, readFile } from "node:fs/promises";
import { abrir, skip, seedV3 } from "./helpers/app.mjs";

/* Barra superior (Ofensiva | GCoins | Mais): montagem, dados reais e funcionamento, em todas as páginas (jsdom, sem CSS). */
const html = async (dir) => (await readdir(dir)).filter((f) => f.endsWith(".html")).map((f) => `${dir}/${f}`);
const PAGINAS = ["index.html", ...(await html("paginas")), ...(await html("paginas/fases"))];
const dia = (a, m, d, h = 12) => new Date(a, m - 1, d, h).getTime();
const hoje = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime(); };
const ontem = (n) => hoje() - n * 86400000;
const chaves = (n) => { const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(ontem(i)); out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); } return out; };

test("barra: está em todas as páginas, com exatamente três botões (Ofensiva, GCoins, Mais) e sem erros", { skip }, async () => {
  for (const pg of PAGINAS.filter((x) => !x.endsWith("fases/licao.html"))) { // o player das aulas não tem barra
    const p = await abrir(pg);
    try {
      assert.equal(p.contar(".barra"), 1, pg);
      assert.deepEqual([...p.d.querySelectorAll(".barra__interno > *")].map((e) => e.id), ["barra-ofensiva", "barra-gcoins", "barra-mais"], pg);
      assert.equal(p.contar(".barra__interno > button"), 3, pg);
      assert.deepEqual(p.errors.filter((e) => /barra|atividade|carteira/i.test(e)), [], pg);
    } finally { await p.fim(); }
  }
});

test("barra: sem dados começa em 0 e 0 (nenhum número fictício) e a chama fica apagada", { skip }, async () => {
  const p = await abrir("index.html");
  assert.equal(p.texto("#barra-ofensiva"), "0");
  assert.equal(p.texto("#barra-gcoins"), "0");
  assert.ok(p.q("#barra-ofensiva").classList.contains("barra__item--apagada"));
  assert.match(p.q("#barra-ofensiva").getAttribute("aria-label"), /Ofensiva: 0 dias/);
  await p.fim();
});

test("barra: ofensiva e saldo vêm dos dados salvos do usuário", { skip }, async () => {
  const p = await abrir("index.html", { storage: {
    "graphos.atividade": JSON.stringify({ v: 1, dias: chaves(12) }),
    "graphos.carteira": JSON.stringify({ v: 1, tx: [{ t: 10, tipo: "credito", valor: 1000, motivo: "Teste" }, { t: 20, tipo: "debito", valor: 150, motivo: "Loja" }] }),
  } });
  assert.equal(p.texto("#barra-ofensiva"), "12");
  /* 850 do extrato salvo + 55 dos marcos de 3 e 7 dias que a ofensiva de 12 dias já merece (js/nucleo/economia.js) */
  assert.equal(p.texto("#barra-gcoins"), "905");
  assert.ok(!p.q("#barra-ofensiva").classList.contains("barra__item--apagada"), "estudou hoje: chama acesa");
  await p.fim();
});

test("barra: fases concluídas hoje contam como dia de estudo, mas progresso migrado (legado) não", { skip }, async () => {
  const done = (legacy) => JSON.stringify({ v: 3, prog: {}, done: { "1.1": { at: ontem(0), legacy } }, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false });
  const real = await abrir("index.html", { raw: done(false) });
  assert.equal(real.texto("#barra-ofensiva"), "1"); await real.fim();
  const migrado = await abrir("index.html", { raw: done(true) });
  assert.equal(migrado.texto("#barra-ofensiva"), "0"); await migrado.fim();
});

test("barra: progresso real numa atividade acende a ofensiva e atualiza a barra na hora", { skip }, async () => {
  const p = await abrir("index.html");
  assert.equal(p.texto("#barra-ofensiva"), "0");
  const J = p.w.Graphos.jornada, fase = J.next();
  fase.needs.forEach((n) => J.evidence(n));
  assert.equal(p.texto("#barra-ofensiva"), "1");
  assert.ok(!p.q("#barra-ofensiva").classList.contains("barra__item--apagada"));
  assert.equal(JSON.parse(p.w.localStorage.getItem("graphos.atividade")).dias.length, 1);
  await p.fim();
});

test("barra: crédito na carteira atualiza o saldo e aparece no histórico do painel", { skip }, async () => {
  const p = await abrir("index.html");
  p.w.Graphos.carteira.creditar({ valor: 1200, motivo: "Fase concluída", chave: "fase:1.1" });
  assert.equal(p.texto("#barra-gcoins"), (1200).toLocaleString("pt-BR"));
  p.click("#barra-gcoins");
  assert.match(p.texto("#painel-gcoins"), /Fase concluída/);
  assert.match(p.texto("#painel-gcoins"), /Loja do GraphosEm breve/);
  await p.fim();
});

test("painéis: abrem, só um por vez, marcam aria-expanded e fecham com Esc", { skip }, async () => {
  const p = await abrir("index.html");
  const vis = (id) => !p.q(id).hidden;
  p.click("#barra-ofensiva");
  assert.ok(vis("#painel-ofensiva")); assert.equal(p.q("#barra-ofensiva").getAttribute("aria-expanded"), "true");
  p.click("#barra-gcoins");
  assert.ok(!vis("#painel-ofensiva") && vis("#painel-gcoins"));
  assert.equal(p.q("#barra-ofensiva").getAttribute("aria-expanded"), "false");
  p.click("#barra-gcoins");
  assert.ok(!vis("#painel-gcoins"), "clicar de novo fecha");
  p.click("#barra-mais");
  assert.ok(vis("#painel-mais"));
  p.d.dispatchEvent(new p.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.ok(!vis("#painel-mais"));
  await p.fim();
});

test("painel da ofensiva: mostra dias, recorde, calendário do mês e navega entre meses limitado ao histórico", { skip }, async () => {
  const p = await abrir("index.html", { storage: { "graphos.atividade": JSON.stringify({ v: 1, dias: chaves(40) }) } });
  p.click("#barra-ofensiva");
  assert.match(p.texto("#painel-ofensiva .painel__numero"), /^40 dias$/);
  assert.match(p.texto("#painel-ofensiva .painel__stats"), /Maior ofensiva40 diasDias de estudo40/);
  assert.ok(p.contar(".cal__dia--estudou") >= 1, "dias estudados do mês marcados");
  assert.equal(p.q('.cal__seta[data-mes="1"]').disabled, true, "não avança além do mês atual");
  p.click('.cal__seta[data-mes="-1"]');
  const mes = p.texto(".cal__titulo");
  p.click('.cal__seta[data-mes="1"]');
  assert.notEqual(p.texto(".cal__titulo"), mes);
  await p.fim();
});

test("painel da ofensiva: mensagem coerente com o estado (estudou hoje, em risco, sem ofensiva)", { skip }, async () => {
  const msg = async (dias) => {
    const p = await abrir("index.html", { storage: { "graphos.atividade": JSON.stringify({ v: 1, dias }) } });
    p.click("#barra-ofensiva");
    const t = p.texto("#painel-ofensiva .painel__texto");
    await p.fim();
    return t;
  };
  assert.match(await msg(chaves(2)), /Você estudou hoje/);
  assert.match(await msg(chaves(3).slice(0, 2)), /Estude hoje para manter a ofensiva de 2 dias/);
  assert.match(await msg([]), /Conclua uma atividade da trilha hoje para começar/);
});

test("menu Mais: contém apenas Configurações, Ajuda e Sair da conta, com links que existem", { skip }, async () => {
  for (const [pg, raiz] of [["index.html", ""], ["paginas/perfil.html", "paginas/"], ["paginas/fases/explorar.html", "paginas/fases/"]]) {
    const p = await abrir(pg);
    p.click("#barra-mais");
    const itens = [...p.d.querySelectorAll("#painel-mais .menu__item")].map((e) => e.textContent.replace(/Em breve/, "").trim());
    assert.deepEqual(itens, ["Configurações", "Ajuda", "Sair da conta"], pg);
    const links = [...p.d.querySelectorAll("#painel-mais a")].map((a) => a.getAttribute("href"));
    assert.equal(links.length, 2, pg);
    assert.ok(links[0].endsWith("configuracoes.html") && links[1].endsWith("ajuda.html"), pg);
    for (const h of links) {
      const alvo = (raiz + h).split("/").reduce((a, s) => (s === ".." ? (a.pop(), a) : (a.push(s), a)), []).join("/");
      await access(alvo).catch(() => assert.fail(`${pg}: link quebrado ${h}`));
    }
    await p.fim();
  }
});

test("menu Mais: Sair da conta fica inativo enquanto não há contas e funciona assim que Graphos.conta.sair existir", { skip }, async () => {
  const a = await abrir("index.html");
  a.click("#barra-mais");
  assert.equal(a.q("#menu-sair").getAttribute("aria-disabled"), "true");
  assert.match(a.texto("#menu-sair"), /Em breve/);
  a.click("#menu-sair");
  assert.ok(!a.q("#painel-mais").hidden, "clique no item inativo não fecha nem faz nada");
  await a.fim();
  const b = await abrir("index.html");
  let saiu = 0;
  b.w.Graphos.conta = { sair: () => saiu++ };
  b.click("#barra-mais");
  assert.equal(b.q("#menu-sair").getAttribute("aria-disabled"), null);
  assert.doesNotMatch(b.texto("#menu-sair"), /Em breve/);
  b.click("#menu-sair");
  assert.equal(saiu, 1);
  assert.ok(b.q("#painel-mais").hidden, "o menu fecha ao sair");
  await b.fim();
});

test("Configurações: o interruptor de reduzir animações salva a preferência e aplica na hora", { skip }, async () => {
  const p = await abrir("paginas/configuracoes.html");
  assert.equal(p.q("#motion").getAttribute("aria-checked"), "false");
  assert.equal(p.d.documentElement.getAttribute("data-motion"), null);
  p.click("#motion");
  assert.equal(p.q("#motion").getAttribute("aria-checked"), "true");
  assert.equal(p.d.documentElement.getAttribute("data-motion"), "reduce");
  assert.equal(JSON.parse(p.w.localStorage.getItem("graphos.config")).reduzirAnimacoes, true);
  p.click("#motion");
  assert.equal(p.d.documentElement.getAttribute("data-motion"), null);
  await p.fim();
  const salva = await abrir("paginas/ajuda.html", { storage: { "graphos.config": JSON.stringify({ v: 1, reduzirAnimacoes: true }) } });
  assert.equal(salva.d.documentElement.getAttribute("data-motion"), "reduce", "preferência salva vale em qualquer página");
  await salva.fim();
});

test("Ajuda: números vêm dos dados reais da jornada e da economia", { skip }, async () => {
  const p = await abrir("paginas/ajuda.html");
  const t = p.texto("#conteudo");
  assert.match(t, /54 fases.*8 seções/);
  for (const v of ["10", "30", "100", "15", "40", "75", "200", "350", "600", "2.000"]) assert.ok(t.includes(v), v);
  assert.match(t, /Ofensiva de 365 dias/);
  await p.fim();
});

test("barra: não altera as restrições (trilha, navegação inferior/lateral e indicadores extras)", { skip }, async () => {
  const p = await abrir("index.html");
  assert.equal(p.contar(".no"), 54, "trilha intacta");
  assert.equal(p.contar(".nav__item"), 5, "navegação principal intacta");
  const barra = p.texto(".barra__interno");
  assert.doesNotMatch(barra, /XP|nível|conquista/i, "sem XP, nível ou conquistas na barra");
  await p.fim();
});
