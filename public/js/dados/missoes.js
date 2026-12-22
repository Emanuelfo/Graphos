/* Programação de missões e desafios. SÓ DADOS. Nunca reordene nem edite entradas já publicadas:
   a data escolhe o item, e todos precisam ver o mesmo conteúdo. Valores em GCoins: dados/economia.js. */
(function (root) {
  root.GraphosMissoesDados = {
    inicio: "2026-12-01",
    diarias: [
      { id: "estudo", nome: "Dia de estudo", desc: "Faça uma atividade ou resolva um desafio.", meta: 1, icone: "check" },
      { id: "atividades", nome: "Na trilha", desc: "Conclua ou revise 2 fases diferentes.", meta: 2, icone: "livro" },
      { id: "desafio", nome: "Desafio do dia", desc: "Acerte o desafio de hoje.", meta: 1, icone: "bandeira" },
      { id: "pratica", nome: "Voltar atrás", desc: "Acerte um desafio de outro dia.", meta: 1, icone: "lapis" }
    ],
    semanais: [
      { id: "dias", nome: "Constância", desc: "Estude em 5 dias diferentes.", meta: 5 },
      { id: "atividades", nome: "Explorador da trilha", desc: "Conclua ou revise 10 fases (contadas uma vez por dia).", meta: 10 },
      { id: "desafios", nome: "Mente afiada", desc: "Acerte 4 desafios diários no próprio dia.", meta: 4 }
    ],
    /* 6 tipos × 5 tabuleiros = 30 desafios. Casas numeradas por linha, a partir de 0. */
    tabuleiros: [[3, 3, [4]], [3, 4, []], [4, 4, []], [3, 4, [1, 10]], [4, 4, [5, 10]]],
    tipos: [
      ["arestas", "Arestas", "Fácil", "Cada salto de cavalo possível é uma aresta. Quantas arestas tem este grafo?"],
      ["grau", "Grau de um vértice", "Fácil", "Qual é o grau da casa A (a quantos saltos diretos ela se liga)?"],
      ["minimo", "Caminho mínimo", "Médio", "Qual é o menor número de saltos para o cavalo ir de A até B?"],
      ["partes", "Conectividade", "Médio", "Quantos componentes conexos tem o grafo dos saltos?"],
      ["ciclos", "Ciclos", "Difícil", "Qual é o menor número de arestas a remover para não sobrar nenhum ciclo?"],
      ["dois", "Distâncias", "Médio", "Quantas casas ficam a exatamente 2 saltos de distância de A?"]
    ]
  };
})(typeof window !== "undefined" ? window : globalThis);
