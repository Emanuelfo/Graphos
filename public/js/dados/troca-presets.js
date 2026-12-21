/* [nucleo] Extraído de js/troca.js (linhas 1-14) do site antigo, sem alteração de lógica. A parte de interface fica fora. */
/* Graphos / troca: troca de cavalos brancos e pretos, sem capturas e com ordem livre de jogadas.
   Etapas: 1 regras · 2 investigar · 3 matemática · 4 tabuleiros irregulares.
   Mínimo exato = busca em largura no espaço de posições; limite inferior = soma das distâncias individuais. */
(function (G) {
  const PRESETS = [
    { id: "reg", nome: "Regular 4×3", r: 4, c: 3, rm: [], W: ["A1", "A3"], B: ["D1", "D3"] },
    { id: "b2", nome: "Sem B2", r: 4, c: 3, rm: ["B2"], W: ["A1", "A3"], B: ["D1", "D3"] },
    { id: "b1", nome: "Sem B1", r: 4, c: 3, rm: ["B1"], W: ["A1", "A3"], B: ["D1", "D3"] },
    { id: "b2c2", nome: "Sem B2 e C2", r: 4, c: 3, rm: ["B2", "C2"], W: ["A1", "A3"], B: ["D1", "D3"] },
    { id: "iso", nome: "A1 sem saída", r: 4, c: 3, rm: ["B3", "C2"], W: ["A1", "A3"], B: ["D1", "D3"] },
    { id: "3x4", nome: "Regular 3×4", r: 3, c: 4, rm: [], W: ["A1", "A4"], B: ["C1", "C4"] },
    { id: "4x4", nome: "Regular 4×4", r: 4, c: 4, rm: [], W: ["A1", "A4"], B: ["D1", "D4"] },
  ];
  G.trocaPresets = PRESETS;
})(window.Graphos);
