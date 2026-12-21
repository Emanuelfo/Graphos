/* [nucleo] Extraído de js/caminhos.js (linhas 1-13) do site antigo, sem alteração de lógica. A parte de interface fica fora. */
/* Graphos / caminhos: o estudante move o cavalo; a busca em largura calcula o mínimo de verdade. */
(function (G) {
  const without = (r, c, rm) => G.allCells(r, c).filter((x) => !rm.includes(x));
  /* Níveis: só definem o tabuleiro e os extremos. O mínimo é sempre calculado. */
  const LEVELS = [
    { id: "n1", nivel: "Iniciante", nome: "Primeiro salto", r: 5, c: 5, from: "A1", to: "B3" },
    { id: "n2", nivel: "Iniciante", nome: "Em poucos saltos", r: 5, c: 5, from: "A1", to: "A3" },
    { id: "n3", nivel: "Intermediário", nome: "A casa ao lado", r: 8, c: 8, from: "A1", to: "B2" },
    { id: "n4", nivel: "Intermediário", nome: "De canto a canto", r: 8, c: 8, from: "A1", to: "H8" },
    { id: "n5", nivel: "Desafio", nome: "Um obstáculo", r: 5, c: 5, from: "A1", to: "A3", rm: ["C2"] },
    { id: "n6", nivel: "Desafio", nome: "Existe caminho?", r: 3, c: 3, from: "A1", to: "B2" },
  ];
  G.caminhosLevels = LEVELS;
})(window.Graphos);
