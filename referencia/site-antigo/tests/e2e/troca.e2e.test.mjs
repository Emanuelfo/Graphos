import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startApp, upTo } from "./harness.mjs";

let app;
before(async () => { app = await startApp(); });
after(async () => { if (app) await app.close(); });
const SKIP = "Playwright/Chromium indisponível (veja docs/testes.md)";

/* Solução mínima do tabuleiro 4×3 (brancos A1,A3 × pretos D1,D3), por busca em largura:
   independe da implementação do jogo, que é o que está sendo testado. */
function solucaoMinima() {
  const rows = "ABCD", saltos = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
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
const movimentos = async (p) => +(/Movimentos\s+(\d+)/.exec(await p.locator("#score").innerText())?.[1] ?? NaN);
const jogar = async (p, lista) => { for (const [a, b] of lista) { await p.tapCell(a); await p.tapCell(b); } await p.waitForTimeout(300); };

test("Troca etapa 1–2: lance ilegal, desfazer, reiniciar; solução longa libera só a etapa 1; mínima libera a 2", async (t) => {
  if (!app) return t.skip(SKIP);
  const mov = solucaoMinima();
  assert.equal(mov.length, 16, "a referência independente confirma o mínimo de 16");
  let p = await app.open("troca.html", { done: upTo("6.4") });
  assert.equal(await p.cta.isDisabled(), true);

  await p.tapCell("A1"); await p.tapCell("B1");                     // B1 não é salto em L
  assert.equal(await movimentos(p), 0, "lance ilegal não conta");
  assert.ok((await p.locator("#fb").innerText()).length > 10, "o jogo explica o motivo");
  await p.locator("#restart").click();                               // limpa a seleção que ficou

  await jogar(p, [["A1", "B3"]]);
  assert.equal(await movimentos(p), 1);
  await p.locator("#undo").click();
  assert.equal(await movimentos(p), 0, "desfazer devolve o lance");
  await jogar(p, [["A1", "B3"], ["B3", "A1"], ["A1", "B3"]]);       // vai e volta
  assert.equal(await movimentos(p), 3);
  await p.locator("#restart").click();
  assert.equal(await movimentos(p), 0, "reiniciar zera o tabuleiro");

  // solução com desvio (2 lances a mais): resolve, mas não é o mínimo
  await jogar(p, [["A1", "B3"], ["B3", "A1"], ...mov]);
  assert.match(await p.locator("#fb").innerText(), /conclu[ií]da em 18/i);
  assert.equal(await p.cta.isEnabled(), true, "etapa 1 concluída");
  assert.equal((await p.state()).done["6.7"], undefined, "mínimo ainda não foi provado");
  /* As etapas desta página pertencem a seções diferentes: a próxima (6.7) só abre depois de 6.5 e 6.6.
     Por isso, concluída a etapa 1, o botão leva de volta ao mapa da trilha. */
  await p.cta.click(); await p.waitForURL(/index\.html/);
  const q = await app.open("troca.html?fase=6.7", { done: upTo("6.7") });
  assert.match(await q.locator("#pstep").textContent(), /Investigar/);
  assert.equal(await q.cta.isDisabled(), true, "etapa 2 exige o mínimo");
  await jogar(q, [["A1", "B3"], ["B3", "A1"], ...mov]);
  assert.equal(await q.cta.isDisabled(), true, "solução com desvio não prova o mínimo");
  const p2 = q;
  p = p2;

  // reinicia e resolve com 16 lances
  await p.locator("#restart").click();
  await jogar(p, mov);
  assert.match(await p.locator("#fb").innerText(), /m[íi]nimo \(16\)/i);
  assert.equal(await p.cta.isEnabled(), true);
  assert.ok((await p.state()).done["6.7"], "fase 3.2 registrada");
  assert.deepEqual(p.errors, []);
});

test("Troca etapa 3: calcular o mínimo libera a etapa e registra 3.3", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("troca.html?fase=8.5", { done: upTo("8.5") });
  assert.match(await p.locator("#pstep").textContent(), /Matem[áa]tica da troca/);
  assert.equal(await p.cta.isDisabled(), true);
  await p.locator("[data-run]").click(); await p.waitForTimeout(500);
  assert.match(await p.locator("#pstep").textContent(), /Limite inferior/);
  assert.equal(await p.cta.isEnabled(), true);
  assert.ok((await p.state()).done["8.5"]);
  await p.cta.click(); await p.waitForTimeout(300);
  assert.match(await p.locator("#pstep").textContent(), /irregulares/i, "avançou para a etapa 4");
  assert.deepEqual(p.errors, []);
});

test("Troca etapa 4: análise do tabuleiro regular não conclui; irregular conclui e registra 3.4", async (t) => {
  if (!app) return t.skip(SKIP);
  /* Critério oficial da 3.4: "calcular a análise de um tabuleiro com casas removidas" —
     vale também o irregular sem solução (aparece como resultado, não como erro). */
  const p = await app.open("troca.html?fase=7.7", { done: upTo("7.7") });
  assert.match(await p.locator("#pstep").textContent(), /irregulares/i);
  assert.equal(await p.cta.isDisabled(), true);
  await p.locator("[data-run]").click(); await p.waitForTimeout(500);       // preset regular
  assert.equal(await p.cta.isDisabled(), true, "tabuleiro regular não conta");
  assert.equal((await p.state()).done["7.7"], undefined);
  await p.locator('[data-preset="iso"]').click();
  await p.locator("[data-run]").click(); await p.waitForTimeout(500);
  assert.match(await p.locator("#pstep").textContent(), /Sem solu/i);
  assert.equal(await p.cta.isEnabled(), true);
  assert.match(await p.cta.innerText(), /concluir/i);
  assert.ok((await p.state()).done["7.7"]);
  assert.deepEqual(p.errors, []);
});

test("Troca etapa 4: irregular com solução mostra o mínimo e conclui", async (t) => {
  if (!app) return t.skip(SKIP);
  const p = await app.open("troca.html?fase=7.7", { done: upTo("7.7") });
  await p.locator('[data-preset="b2"]').click();
  await p.locator("[data-run]").click(); await p.waitForTimeout(500);
  assert.match(await p.locator("#pstep").textContent(), /Limite inferior/);
  assert.equal(await p.cta.isEnabled(), true);
  assert.ok((await p.state()).done["7.7"]);
  assert.deepEqual(p.errors, []);
});
