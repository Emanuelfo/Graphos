/* [nucleo] Extraído de js/regras.js (linhas 1-71) do site antigo, sem alteração de lógica. A parte de interface fica fora. */
/* Graphos / regras: definem quais elementos da estrutura se relacionam.
   A regra não conhece a representação visual; só diz quem se conecta com quem. */
(function (G) {
  const SIGN = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  /* Direções deslizantes: a peça anda quantas casas quiser, mas só até antes de um
     buraco do tabuleiro. Uma casa ausente bloqueia a passagem — é assim que retirar
     casas muda o grafo da torre, do bispo, da dama e do rei. */
  const DESLIZA = (dirs) => ({
    offsets: dirs,
    related(el, at) {
      const out = [];
      for (const [dr, dc] of dirs)
        for (let k = 1; k < 20; k++) {
          const id = at(el.r + dr * k, el.c + dc * k);
          if (!id) break;
          out.push(id);
        }
      return out;
    },
  });
  /* Saltos: o cavalo pula por cima do que estiver no caminho; só o destino importa. */
  const SALTA = (dirs) => ({
    offsets: dirs,
    related(el, at) {
      return dirs.map(([dr, dc]) => at(el.r + dr, el.c + dc)).filter(Boolean);
    },
  });

  G.rules = {
    knight: {
      id: 'knight',
      nome: 'Movimento do cavalo',
      descricao: 'Dois passos numa direção e um na perpendicular, formando um “L”. Cada salto permitido liga duas casas.',
      nota: 'Cada salto de cavalo muda a cor da casa; por isso, casas da mesma cor ficam sempre a distância par.',
      offsets: [[1, 2], [1, -2], [-1, 2], [-1, -2], [2, 1], [2, -1], [-2, 1], [-2, -1]],
      related(el, at) {
        return this.offsets.map(([dr, dc]) => at(el.r + dr, el.c + dc)).filter(Boolean);
      },
    },
    rook: {
      id: 'rook',
      nome: 'Movimento da torre',
      descricao: 'Anda qualquer número de casas na horizontal ou na vertical, sempre em linha reta.',
      nota: 'A torre alcança toda a linha e toda a coluna até a borda ou até uma casa ausente.',
      ...DESLIZA([[1, 0], [-1, 0], [0, 1], [0, -1]]),
    },
    bishop: {
      id: 'bishop',
      nome: 'Movimento do bispo',
      descricao: 'Anda qualquer número de casas nas diagonais.',
      nota: 'O bispo nunca muda a cor da casa. Num tabuleiro sem casas removidas, isso divide o grafo em duas componentes: casas claras e casas escuras.',
      ...DESLIZA(SIGN),
    },
    queen: {
      id: 'queen',
      nome: 'Movimento da dama',
      descricao: 'Reúne os movimentos da torre e do bispo: linhas, colunas e diagonais.',
      nota: 'É a peça que liga mais casas: num tabuleiro 8 × 8 cada casa do centro tem 27 arestas.',
      ...DESLIZA([[1, 0], [-1, 0], [0, 1], [0, -1], ...SIGN]),
    },
    king: {
      id: 'king',
      nome: 'Movimento do rei',
      descricao: 'Anda uma única casa em qualquer direção, inclusive nas diagonais.',
      nota: 'Poucas arestas por casa, mas o grafo do rei é conexo: de qualquer casa se chega a qualquer outra.',
      ...SALTA([[1, 0], [-1, 0], [0, 1], [0, -1], ...SIGN]),
    },
  };
  /* Ordem de apresentação na atividade "Peças como grafos". */
  G.pecas = ['knight', 'rook', 'bishop', 'queen', 'king'];
  /* Salto personalizado (a, b): a casas num sentido e b no perpendicular. (2, 1) é o cavalo. */
  G.salto = (a, b) => {
    const vistos = new Map();
    for (const [x, y] of [[a, b], [b, a]])
      for (const [i, j] of SIGN) vistos.set(x * i + ',' + y * j, [x * i, y * j]);
    vistos.delete('0,0');
    return { id: 'salto', nome: `Salto (${a}, ${b})`, descricao: `Anda ${a} numa direção e ${b} na perpendicular, saltando o que houver no caminho.`, ...SALTA([...vistos.values()]) };
  };
  G.rule = (p) => (p.rule.type === 'salto' ? G.salto(p.rule.a, p.rule.b) : G.rules[p.rule.type]);
})(window.Graphos);
