/* [nucleo] Extraído de js/combinatoria.js (linhas 1-115) do site antigo, sem alteração de lógica. A parte de interface fica fora. */
/* Graphos / combinatória: disposições iniciais do Xadrez de Fischer (Xadrez 960).
   Regras: oito casas da primeira fileira; as peças brancas ocupam a fileira e as pretas a espelham;
   os dois bispos ficam em casas de cores opostas e o rei fica entre as duas torres.
   Peças do mesmo tipo são indistinguíveis. A contagem é verificada por enumeração (ver testes). */
(function (G) {
  const WORD = "BBKNNQRR"; // multiconjunto de peças: 2 bispos, rei, 2 cavalos, dama, 2 torres
  /* Convenção do tabuleiro: casa a1 (índice 0) é escura; índices ímpares são claras. */
  const dark = (i) => i % 2 === 0;
  const choose = (n, k) => {
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return Math.round(r);
  };
  const PAIRS = []; // as C(5,2) = 10 escolhas de duas casas entre cinco livres
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) PAIRS.push([a, b]);

  const isValid = (pos) => {
    if (typeof pos !== "string" || pos.length !== 8) return false;
    if ([...pos].sort().join("") !== WORD) return false;
    const b = [...pos].map((c, i) => (c === "B" ? i : -1)).filter((i) => i >= 0);
    if (dark(b[0]) === dark(b[1])) return false;
    return pos.indexOf("R") < pos.indexOf("K") && pos.indexOf("K") < pos.lastIndexOf("R");
  };

  /* Gera todos os arranjos distintos do multiconjunto (8!/(2!·2!·2!) = 5040)
     e aplica as regras uma a uma: é a enumeração, a ser comparada com a contagem. */
  const enumerate = () => {
    const left = {};
    for (const c of WORD) left[c] = (left[c] || 0) + 1;
    const out = [];
    (function rec(cur) {
      if (cur.length === 8) return void out.push(cur);
      for (const c in left) {
        if (!left[c]) continue;
        left[c]--;
        rec(cur + c);
        left[c]++;
      }
    })("");
    const opposite = out.filter((pos) => {
      const b = [...pos].map((c, i) => (c === "B" ? i : -1)).filter((i) => i >= 0);
      return dark(b[0]) !== dark(b[1]);
    });
    return {
      all: out.length,
      bishopsOpposite: opposite.length,
      valid: opposite.filter(isValid),
    };
  };

  /* Os cinco passos da construção; `ways` é o número de escolhas em cada um. */
  const steps = () => {
    const light = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !dark(i)).length;
    const drk = 8 - light;
    const rkr = new Set(["RKR", "RRK", "KRR"]);
    const rkrOk = [...rkr].filter((s) => s.indexOf("R") < s.indexOf("K") && s.indexOf("K") < s.lastIndexOf("R")).length;
    return [
      { id: "bispo-claro", nome: "Bispo em casa clara", ways: light },
      { id: "bispo-escuro", nome: "Bispo em casa escura", ways: drk },
      { id: "dama", nome: "Dama", ways: 8 - 2 },
      { id: "cavalos", nome: "Dois cavalos", ways: choose(5, 2) },
      { id: "torres-rei", nome: "Torre, rei, torre", ways: rkrOk },
    ];
  };

  /* Numeração de Scharnagl: 0–959 ↔ disposição (518 é a posição tradicional). */
  const fromNumber = (n) => {
    if (!Number.isInteger(n) || n < 0 || n > 959) return null;
    const pos = Array(8).fill(null),
      free = () => pos.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
    let q = n;
    pos[1 + 2 * (q % 4)] = "B";
    q = Math.floor(q / 4);
    pos[2 * (q % 4)] = "B";
    q = Math.floor(q / 4);
    pos[free()[q % 6]] = "Q";
    q = Math.floor(q / 6);
    let f = free();
    const [a, b] = PAIRS[q];
    pos[f[a]] = "N";
    pos[f[b]] = "N";
    f = free();
    pos[f[0]] = "R";
    pos[f[1]] = "K";
    pos[f[2]] = "R";
    return pos.join("");
  };
  const toNumber = (pos) => {
    if (!isValid(pos)) return null;
    const a = [...pos],
      light = a.findIndex((c, i) => c === "B" && !dark(i)),
      drk = a.findIndex((c, i) => c === "B" && dark(i));
    let n = (light - 1) / 2 + 4 * (drk / 2);
    let free = a.map((c, i) => (c === "B" ? -1 : i)).filter((i) => i >= 0);
    n += 16 * free.indexOf(a.indexOf("Q"));
    free = free.filter((i) => a[i] !== "Q");
    const kn = free.map((i, k) => (a[i] === "N" ? k : -1)).filter((k) => k >= 0);
    n += 96 * PAIRS.findIndex(([x, y]) => x === kn[0] && y === kn[1]);
    return n;
  };

  G.fischer = {
    WORD,
    isValid,
    enumerate,
    steps,
    fromNumber,
    toNumber,
    dark,
    choose,
    countByPrinciple: () => ({
      steps: steps(),
      total: steps().reduce((p, s) => p * s.ways, 1),
    }),
  };
})(window.Graphos);
