/* Robôs de jogador: resolvem fases pela interface (cliques, campos, seleções) e conferem a recusa de respostas erradas. */
import assert from "node:assert/strict";
import { abrir, espera } from "./app.mjs";

function clicar(p, id) {
  const el = p.q(`#bsvg [data-id="${id}"]`);
  assert.ok(el, `casa/vértice ${id} não existe na figura`);
  el.dispatchEvent(new p.w.MouseEvent("click", { bubbles: true }));
}
const jogar = (p, moves) => moves.forEach((m) => { clicar(p, m.f); clicar(p, m.t); });
const D = (c, x) => (typeof x === "function" ? x(c) : x);

function montar(p, fase) {
  const sel = (s) => p.q(s);
  const celula = (id) => clicar(p, id);
    if (fase === "6.8") {
    p.click('[data-dim="cols"][data-d="1"]');
    p.click('[data-tool="W"]'); ["A1", "A4"].forEach(celula);
    p.click('[data-tool="B"]'); ["C1", "C4"].forEach(celula);
    p.click("#lic-next");
  } else if (fase === "7.2") {
    p.click('[data-tool="aresta"]');
    for (const k of ["A1|B3", "A1|C2"]) sel(`[data-edge="${k}"]`).dispatchEvent(new p.w.MouseEvent("click", { bubbles: true }));
    p.click("#lic-next");
  } else if (fase === "7.8") {
    p.click('[data-pv="ok"]');
    p.click('[data-tool="casa"]'); celula("B2"); p.click("#lic-next");
  } else if (fase === "8.7") {
    p.click("#lic-next");
  } else throw new Error("montar sem robô em " + fase);
}

export function etapa(p, fase, errar = false) {
  const T = p.w.Graphos.licaoTest, N = p.w.Graphos.guarini, e = T.E[T.i], c = T.mk(e), t = e.t;
  const ir = () => p.click("#lic-next");
  const op = (k) => p.click(`.lic-opts [data-k="${k}"]`);
  if (t === "explica") return;
  if (t === "texto") return ir();
  if (t === "escolha") {
    const certa = D(c, e.certa);
    if (certa === "qualquer") return op(0);
    op(errar ? (certa === 0 ? 1 : 0) : certa); ir();
  } else if (t === "numero") {
    const v = D(c, e.valor);
    const bt = [...p.d.querySelectorAll(".lic-opts .choice")].find((b) => (Number(b.textContent) === v) !== errar);
    p.click(bt); ir();
  } else if (t === "marcar") {
    for (const v of D(c, e.alvo)) { clicar(p, v); if (e.qualquer || errar) break; }
    ir();
  } else if (t === "ligar") {
    for (const k of D(c, e.alvo).map((x) => x.slice().sort().join("|"))) { const [a, b] = k.split("|"); clicar(p, a); clicar(p, b); }
    ir();
  } else if (t === "julgar") {
    e.itens(c).forEach((it, k) => {
      const r = N.play(c.cfg, it.moves, c.g), v = r.bad ? 1 : r.solved ? 0 : 2;
      p.click(`[data-view="${k}"]`); p.click(`[data-ans="${v}"]`);
      if (v === 1) p.click(`[data-err="${r.bad.i + 1}"]`);
    });
    ir();
  } else if (t === "jogar") {
    const st0 = { W: [...c.cfg.W], B: [...c.cfg.B] };
    if (e.livre) {
      let st = st0, col = "W"; const mv = [];
      for (let k = 0; k < 8 && (k < e.livre.movimentos || new Set(mv.map((m) => m.c)).size < 2); k++) { const l = N.legalMoves(c.g, st, c.cfg); const m = l.filter((x) => x.c === col)[0] || l[0]; mv.push(m); st = N.apply(st, m); col = col === "W" ? "B" : "W"; }
      jogar(p, mv);
    } else if (e.diferente || e.difereDe !== undefined) {
      const ref = c.sol.moves[0]; let alt = null;
      for (const m of N.legalMoves(c.g, st0, c.cfg)) {
        if (m.f === ref.f && m.t === ref.t) continue;
        const r = N.solveFrom(c.cfg, N.apply(st0, m));
        if (r.status === "ok") { alt = [m, ...r.moves]; break; }
      }
      assert.ok(alt, "deveria existir um caminho diferente");
      jogar(p, alt);
    } else jogar(p, c.sol.moves);
    if (!e.livre) ir();
  } else if (t === "montar") montar(p, fase);
  else throw new Error("tipo sem robô: " + t);
}


/* Joga todas as etapas de uma lição (página licao.html já aberta) e confere cada conclusão. */
export function jogarLicao(p, id) {
  const T = p.w.Graphos.licaoTest;
  assert.ok(T, "motor da lição não montou a atividade");
  for (let k = 0; k < T.E.length; k++) {
    assert.equal(T.i, k);
    etapa(p, id);
    assert.notEqual(T.score[k], false, `etapa ${k + 1} (${T.E[k].t}) deveria contar como acerto`);
    p.click("#lic-next");
    assert.ok(T.ok[k], `etapa ${k + 1} (${T.E[k].t}) não foi concluída: ${p.fb().slice(0, 160)}`);
  }
}

export const no = (p, id) => p.q(`svg.v g.cell[data-id="${id}"]`);
export const jogarTroca = async (p, lista) => { for (const [a, b] of lista) { p.tap(a); p.tap(b); } await espera(300); };

/* Solução mínima do 4×3 (brancos A1,A3 × pretos D1,D3), por busca em largura independente do jogo. */
export function solucaoMinima() {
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

/* Menor número de saltos do cavalo entre duas casas de um tabuleiro rows×cols (rótulos A1, B3...) */
export function caminhoCavalo(rows, cols, de, para) {
  const R = "ABCDEFGH", saltos = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const viz = (x) => saltos.map(([dr, dc]) => [R.indexOf(x[0]) + dr, +x.slice(1) - 1 + dc]).filter(([r, c]) => r >= 0 && r < rows && c >= 0 && c < cols).map(([r, c]) => `${R[r]}${c + 1}`);
  const prev = new Map([[de, null]]); const fila = [de];
  while (fila.length) { const x = fila.shift(); for (const y of viz(x)) if (!prev.has(y)) { prev.set(y, x); fila.push(y); } }
  const out = []; for (let x = para; x; x = prev.get(x)) out.unshift(x);
  return out;
}
