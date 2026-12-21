import test from "node:test";
import assert from "node:assert/strict";
import { abrir, upTo, skip, espera } from "./helpers/app.mjs";

/* Atividades da trilha jogadas pela interface (DOM simulado): gesto → validação → conclusão → desbloqueio → persistência.
   Roteiros derivados dos testes de navegador do site antigo (referencia/site-antigo/tests/e2e). */
const F = (pagina, id, extra = {}) => abrir(`paginas/fases/${pagina}.html?fase=${id}`, { done: upTo(id), ...extra });

test("Explorar 3.1 Vértice: uma casa não conclui; canto + centro (graus diferentes) conclui e grava", { skip }, async () => {
  const p = await F("explorar", "3.1");
  assert.equal(p.ctaLivre, false);
  p.tap("A1");
  assert.match(p.fb(), /grau/i);
  assert.equal(p.ctaLivre, false);
  p.tap("C3");
  assert.match(p.fb(), /graus diferentes/i);
  assert.equal(p.ctaLivre, true);
  assert.ok(p.state().done["3.1"]);
  assert.deepEqual(p.errors, []);
});

test("Explorar 3.2 Aresta: resposta errada não conclui; certa conclui", { skip }, async () => {
  const p = await F("explorar", "3.2");
  p.tap("B3");
  assert.match(p.fb(), /saem|sai/);
  p.click('[data-choose="8"]'); p.click("#sv-cta"); await espera(250);
  assert.equal(p.state().done["3.2"], undefined);
  p.click('[data-choose="2"]'); p.click("#sv-cta"); await espera(300);
  assert.match(p.fb(), /Isso mesmo/);
  assert.ok(p.state().done["3.2"]);
  assert.deepEqual(p.errors, []);
});

test("Explorar 3.4 Adjacência: exige um par adjacente e um não adjacente", { skip }, async () => {
  const p = await F("explorar", "3.4");
  p.tap("A1"); p.tap("B3");
  assert.match(p.fb(), /s[ãa]o adjacentes/);
  assert.equal(p.ctaLivre, false);
  p.tap("A1"); p.tap("A2");
  assert.match(p.fb(), /n[ãa]o s[ãa]o adjacentes/);
  assert.equal(p.ctaLivre, true);
  assert.ok(p.state().done["3.4"]);
  assert.deepEqual(p.errors, []);
});

test("Explorar 4.1 Caminho: salto ilegal é explicado; 3 arestas válidas concluem", { skip }, async () => {
  const p = await F("explorar", "4.1");
  p.tap("A1"); p.tap("A2");
  assert.ok(p.fb().length > 0);
  assert.equal(p.ctaLivre, false);
  assert.equal(p.state().done["4.1"], undefined);
  p.tap("B3"); p.tap("C1"); p.tap("A2");
  assert.equal(p.ctaLivre, true);
  assert.ok(p.state().done["4.1"]);
  assert.deepEqual(p.errors, []);
});

test("Explorar 4.4 Distância: aposta errada não conclui; certa conclui; 'não existe' num par conectado é recusado", { skip }, async () => {
  const p = await F("explorar", "4.4");
  assert.equal(p.existe("#guess"), false);
  p.tap("A1"); p.tap("B3");
  p.fill("#guess", "5"); p.click("#sv-cta"); await espera(300);
  assert.equal(p.state().done["4.4"], undefined);
  p.click("[data-check-none]"); await espera(250);
  assert.equal(p.state().done["4.4"], undefined);
  p.fill("#guess", "1"); p.click("#sv-cta"); await espera(300);
  assert.ok(p.state().done["4.4"]);
  assert.deepEqual(p.errors, []);
});

test("Peças 4.6: etapa 1 (graus) e etapa 2 (caminhos) concluem e gravam o progresso", { skip }, async () => {
  const p = await F("pecas", "4.6");
  assert.equal(p.ctaLivre, false);
  p.tap("A1");
  p.click('#peca [data-peca="queen"]');
  p.tap("A1");
  p.click("[data-check-graus]"); await espera(300);
  assert.match(p.fb(), /grau/i);
  assert.equal(p.ctaLivre, true);
  assert.match(p.ctaTexto, /pr[óo]xima etapa/i);
  assert.equal(p.state().done["4.6"], undefined, "só conclui com as duas etapas");
  p.click("#sv-cta"); await espera(300);
  assert.equal(p.ctaLivre, false);
  p.click('#peca [data-peca="rook"]');
  p.tap("A1"); p.tap("A5");
  p.click("[data-check-caminho]"); await espera(400);
  assert.equal(p.ctaLivre, true);
  assert.match(p.ctaTexto, /concluir/i);
  assert.ok(p.state().done["4.6"]);
  assert.deepEqual(p.errors, []);
});

test("Caminhos 4.3: chegar ao destino libera, avança de nível e grava a evidência", { skip }, async () => {
  const p = await abrir("paginas/fases/caminhos.html?fase=4.3", { done: upTo("4.3") });
  assert.equal(p.ctaLivre, false);
  p.tap("B3"); await espera(400);
  assert.match(p.fb(), /1 salto, o m[íi]nimo/);
  assert.equal(p.ctaLivre, true);
  assert.match(p.ctaTexto, /pr[óo]ximo desafio/i);
  p.click("#sv-cta"); await espera(300);
  assert.match(p.texto("#ctask"), /Em poucos saltos/);
  assert.equal(p.ctaLivre, false, "o nível seguinte recomeça bloqueado");
  assert.deepEqual(p.errors, []);
});

test("Hipóteses 8.2: previsão errada pede nova tentativa; certa conclui", { skip }, async () => {
  const p = await abrir("paginas/fases/laboratorio.html?fase=8.2", { done: upTo("8.2") });
  assert.equal(p.ctaLivre, false, "sem previsão não há o que testar");
  p.fill("#pred", "3"); await espera(150);
  assert.equal(p.ctaLivre, true);
  p.click("#sv-cta"); await espera(400);
  assert.match(p.fb(), /Voc[êe] previu 3/);
  assert.match(p.ctaTexto, /testar de novo/i);
  assert.equal(p.state().done["8.2"], undefined);
  p.fill("#pred", "4"); await espera(150);
  p.click("#sv-cta"); await espera(400);
  assert.match(p.fb(), /Previs[ãa]o confirmada/);
  assert.match(p.ctaTexto, /concluir/i);
  assert.ok(p.state().done["8.2"]);
  assert.deepEqual(p.errors, []);
});

test("Combinatória 8.3: sem progresso aparece bloqueada; com pré-requisitos monta, conta, enumera os 960 e registra", { skip }, async () => {
  const b = await abrir("paginas/fases/combinatoria.html?fase=8.3");
  assert.equal(b.existe("#sv-cta"), false);
  assert.match(b.texto("main"), /Fase bloqueada/i);
  const p = await abrir("paginas/fases/combinatoria.html?fase=8.3", { done: upTo("8.3") });
  assert.equal(p.state()?.done?.["8.3"], undefined);
  assert.equal(p.ctaLivre, false);
  p.click("#random"); await espera(300);
  assert.equal(p.ctaLivre, true);
  assert.match(p.ctaTexto, /contar/i);
  p.click("#sv-cta"); await espera(300);
  assert.match(p.ctaTexto, /enumerar/i);
  assert.match(p.texto(".panel-late"), /5\s?040/);
  assert.match(p.texto(".panel-late"), /960/);
  p.click("#sv-cta");
  for (let k = 0; k < 150 && !p.existe("#enum-out .fb"); k++) await espera(100);
  assert.match(p.texto("#enum-out .fb"), /960/);
  assert.match(p.ctaTexto, /concluir/i);
  assert.ok(p.state().done["8.3"]);
  p.click("#sv-cta");
  assert.ok(p.navegou.length > 0, "volta ao mapa da trilha");
  assert.deepEqual(p.errors, []);
});

const no = (p, id) => p.q(`svg.v g.cell[data-id="${id}"]`);

test("Redes 4.7 (transporte): resposta errada não libera; certa libera, grava e avança", { skip }, async () => {
  const p = await abrir("paginas/fases/redes.html?fase=4.7", { done: upTo("4.7") });
  assert.equal(p.ctaLivre, false);
  p.fill("#guess", "1"); p.click("[data-conferir]");
  assert.match(p.fb(), /n[ãa]o 1/);
  assert.equal(p.ctaLivre, false);
  assert.equal(p.state().done["4.7"], undefined);
  p.fill("#guess", "3"); p.click("[data-conferir]"); await espera(300);
  assert.equal(p.ctaLivre, true);
  assert.match(p.ctaTexto, /pr[óo]xima rede/i);
  assert.ok(p.state().done["4.7"]);
  p.click("#sv-cta"); await espera(300);
  assert.match(p.texto("#ctask"), /computadores/i);
  assert.deepEqual(p.errors, []);
});

test("Redes 4.8 (computadores): dispositivo comum não conclui; ponto de articulação conclui", { skip }, async () => {
  const p = await abrir("paginas/fases/redes.html?fase=4.8", { done: upTo("4.8") });
  assert.match(p.texto("#ctask"), /computadores/i);
  assert.equal(p.ctaLivre, false);
  p.toque(no(p, "A1")); await espera(250);
  assert.match(p.fb(), /n[ãa]o [ée] ponto de articula/i);
  assert.equal(p.state().done["4.8"], undefined);
  p.toque(no(p, "B3")); await espera(300);
  assert.match(p.fb(), /ponto de articula/i);
  assert.equal(p.ctaLivre, true);
  assert.ok(p.state().done["4.8"]);
  assert.deepEqual(p.errors, []);
});

test("Redes 4.9 (social): ligação inexistente, trajeto ruim, trajeto bom, conclusão e saída", { skip }, async () => {
  const p = await abrir("paginas/fases/redes.html?fase=4.9", { done: upTo("4.9") });
  assert.match(p.texto("#ctask"), /Ana/);
  p.toque(no(p, "A1")); p.toque(no(p, "C1"));
  assert.match(p.fb(), /n[ãa]o existe liga/i);
  for (const id of ["A3", "C3", "B2", "C1"]) p.toque(no(p, id));
  p.click("[data-conferir]"); await espera(250);
  assert.match(p.fb(), /soma\s*(<b>)?10/i);
  assert.equal(p.ctaLivre, false);
  assert.equal(p.state().done["4.9"], undefined);
  const limpar = [...p.d.querySelectorAll("button")].find((b) => /limpar trajeto/i.test(b.textContent));
  limpar.click();
  for (const id of ["A1", "A3", "B2", "C1"]) p.toque(no(p, id));
  p.click("[data-conferir]"); await espera(300);
  assert.equal(p.ctaLivre, true);
  assert.match(p.ctaTexto, /concluir/i);
  assert.match(p.fb(), /menor soma/i);
  assert.ok(p.state().done["4.9"]);
  p.click("#sv-cta");
  assert.ok(p.navegou.length > 0);
  assert.deepEqual(p.errors, []);
});

/* Solução mínima do 4×3 (brancos A1,A3 × pretos D1,D3) por busca em largura, independente da implementação do jogo. */
function solucaoMinima() {
  const rows = "ABCD", saltos = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const viz = (x) => saltos.map(([dr, dc]) => [rows.indexOf(x[0]) + dr, +x[1] - 1 + dc]).filter(([r, c]) => r >= 0 && r < 4 && c >= 0 && c < 3).map(([r, c]) => `${rows[r]}${c + 1}`);
  const key = (W, B) => [...W].sort() + "|" + [...B].sort();
  const W0 = ["A1", "A3"], B0 = ["D1", "D3"], alvo = key(B0, W0);
  const prev = new Map([[key(W0, B0), null]]); const fila = [[W0, B0]];
  while (fila.length) {
    const [W, B] = fila.shift();
    if (key(W, B) === alvo) break;
    for (const lado of [0, 1]) {
      const grp = lado ? B : W, outro = lado ? W : B;
      for (const k of grp) for (const t of viz(k)) {
        if (grp.includes(t) || outro.includes(t)) continue;
        const ng = grp.map((v) => (v === k ? t : v));
        const [nW, nB] = lado ? [outro, ng] : [ng, outro];
        const kk = key(nW, nB);
        if (!prev.has(kk)) { prev.set(kk, { de: key(W, B), mov: [k, t] }); fila.push([nW, nB]); }
      }
    }
  }
  const movs = []; let k = alvo;
  while (prev.get(k)) { movs.unshift(prev.get(k).mov); k = prev.get(k).de; }
  return movs;
}
const movimentos = (p) => +(/Movimentos\s*(\d+)/.exec(p.texto("#score"))?.[1] ?? NaN);
const jogar = async (p, lista) => { for (const [a, b] of lista) { p.tap(a); p.tap(b); } await espera(300); };

test("Troca 6.4: lance ilegal, desfazer, reiniciar; solução com desvio libera só a etapa 1; mínima libera a 6.7", { skip }, async () => {
  const mov = solucaoMinima();
  assert.equal(mov.length, 16, "a referência independente confirma o mínimo de 16");
  let p = await abrir("paginas/fases/troca.html?fase=6.4", { done: upTo("6.4") });
  assert.equal(p.ctaLivre, false);
  p.tap("A1"); p.tap("B1");
  assert.equal(movimentos(p), 0, "lance ilegal não conta");
  assert.ok(p.fb().length > 10, "o jogo explica o motivo");
  p.click("#restart");
  await jogar(p, [["A1", "B3"]]);
  assert.equal(movimentos(p), 1);
  p.click("#undo");
  assert.equal(movimentos(p), 0, "desfazer devolve o lance");
  await jogar(p, [["A1", "B3"], ["B3", "A1"], ["A1", "B3"]]);
  assert.equal(movimentos(p), 3);
  p.click("#restart");
  assert.equal(movimentos(p), 0, "reiniciar zera o tabuleiro");
  await jogar(p, [["A1", "B3"], ["B3", "A1"], ...mov]);
  assert.match(p.fb(), /conclu[ií]da em 18/i);
  assert.equal(p.ctaLivre, true, "etapa 1 concluída");
  assert.ok(p.state().done["6.4"]);
  assert.equal(p.state().done["6.7"], undefined, "o mínimo ainda não foi provado");
  const q = await abrir("paginas/fases/troca.html?fase=6.7", { done: upTo("6.7") });
  assert.match(q.texto("#pstep"), /Investigar/);
  assert.equal(q.ctaLivre, false, "etapa 2 exige o mínimo");
  await jogar(q, [["A1", "B3"], ["B3", "A1"], ...mov]);
  assert.equal(q.ctaLivre, false, "solução com desvio não prova o mínimo");
  q.click("#restart");
  await jogar(q, mov);
  assert.match(q.fb(), /m[íi]nimo \(16\)/i);
  assert.equal(q.ctaLivre, true);
  assert.ok(q.state().done["6.7"]);
  assert.deepEqual([...p.errors, ...q.errors], []);
});

test("Troca 8.5: calcular o mínimo libera a etapa e registra a fase", { skip }, async () => {
  const p = await abrir("paginas/fases/troca.html?fase=8.5", { done: upTo("8.5") });
  assert.match(p.texto("#pstep"), /Matem[áa]tica da troca/);
  assert.equal(p.ctaLivre, false);
  p.click("[data-run]"); await espera(500);
  assert.match(p.texto("#pstep"), /Limite inferior/);
  assert.equal(p.ctaLivre, true);
  assert.ok(p.state().done["8.5"]);
  p.click("#sv-cta"); await espera(300);
  assert.match(p.texto("#pstep"), /irregulares/i);
  assert.deepEqual(p.errors, []);
});

test("Troca 7.7: tabuleiro regular não conclui; irregular sem solução conclui; irregular com solução conclui", { skip }, async () => {
  const p = await abrir("paginas/fases/troca.html?fase=7.7", { done: upTo("7.7") });
  assert.match(p.texto("#pstep"), /irregulares/i);
  assert.equal(p.ctaLivre, false);
  p.click("[data-run]"); await espera(500);
  assert.equal(p.ctaLivre, false, "tabuleiro regular não conta");
  assert.equal(p.state()?.done?.["7.7"], undefined);
  p.click('[data-preset="iso"]'); p.click("[data-run]"); await espera(500);
  assert.match(p.texto("#pstep"), /Sem solu/i);
  assert.equal(p.ctaLivre, true);
  assert.ok(p.state().done["7.7"]);
  const q = await abrir("paginas/fases/troca.html?fase=7.7", { done: upTo("7.7") });
  q.click('[data-preset="b2"]'); q.click("[data-run]"); await espera(500);
  assert.match(q.texto("#pstep"), /Limite inferior/);
  assert.ok(q.state().done["7.7"]);
  assert.deepEqual([...p.errors, ...q.errors], []);
});

test("Modo livre (?livre=1): a atividade funciona como ferramenta, sem XP e sem alterar a trilha", { skip }, async () => {
  const p = await abrir("paginas/fases/explorar.html?livre=1");
  assert.equal(p.existe(".gate"), false, "ferramenta livre nunca é bloqueada");
  p.tap("A1"); p.tap("C3");
  assert.equal(p.state(), null, "nada é gravado no progresso");
  assert.deepEqual(p.errors, []);
});

test("bloqueio: os links da tela de fase bloqueada levam a páginas que existem", { skip }, async () => {
  const { existsSync } = await import("node:fs");
  const p = await abrir("paginas/fases/explorar.html?fase=4.4");
  assert.match(p.texto("main"), /Fase bloqueada/i);
  const hrefs = [...p.d.querySelectorAll(".gate a")].map((a) => a.getAttribute("href"));
  assert.ok(hrefs.length >= 2);
  hrefs.forEach((h) => assert.ok(existsSync(("paginas/fases/" + h.split("?")[0]).replace(/[^/]+\/\.\.\//g, "")), `link do bloqueio quebrado: ${h}`));
});
