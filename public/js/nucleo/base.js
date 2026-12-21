/* [nucleo] Espaço de nomes, casas do tabuleiro, modelo do projeto da bancada e sua persistência ("graphos.projeto").
   Extraído de js/main.js (linhas 63-131) do site antigo, sem alteração de lógica; a casca de interface ficou de fora. */
window.Graphos = window.Graphos || {};
(function (G) {
  /* ---------- Estrutura: casas de um tabuleiro ---------- */
  G.cellId = (r, c) => String.fromCharCode(65 + r) + (c + 1); // linhas A-T, colunas 1-20
  G.allCells = (rows, cols) => {
    const ids = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) ids.push(G.cellId(r, c));
    return ids;
  };
  /* Elementos ativos da estrutura, com coordenadas. */
  G.elements = (s) => {
    const act = new Set(s.active),
      out = [];
    for (let r = 0; r < s.rows; r++)
      for (let c = 0; c < s.cols; c++) {
        const id = G.cellId(r, c);
        if (act.has(id)) out.push({ id, r, c });
      }
    return out;
  };

  /* ---------- Projeto (persistido em localStorage entre as páginas) ---------- */
  const KEY = "graphos.projeto";
  G.newProject = (kind = "tabuleiro") => ({
    kind, // 'tabuleiro' | 'cavalos'
    structure: { rows: 4, cols: 3, active: G.allCells(4, 3) },
    rule: { type: "knight" },
    pieces: { W: [], B: [] },
    positions: null,
    layout: "grade",
    seed: 1,
    origin: null,
    dest: null,
    solution: null,
    exampleId: null,
  });
  const load = () => {
    try {
      const p = JSON.parse(localStorage.getItem(KEY));
      return p && p.structure ? p : null;
    } catch (e) {
      return null;
    }
  };
  G.project = load() || G.newProject();
  G.save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(G.project));
    } catch (e) {
      /* armazenamento indisponível */
    }
    document.dispatchEvent(new Event("graphos:save"));
  };
  /* Invalida o que depende do que foi alterado. */
  G.reset = (level) => {
    const p = G.project;
    p.solution = null;
    p.exampleId = null;
    if (level === "structure") {
      p.positions = null;
      p.origin = p.dest = null;
    }
    G.save();
  };
  G.pieceMap = (p) => {
    const m = {};
    p.pieces.W.forEach((id) => (m[id] = "W"));
    p.pieces.B.forEach((id) => (m[id] = "B"));
    return m;
  };
})(window.Graphos);
