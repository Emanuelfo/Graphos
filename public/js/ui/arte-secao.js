/* Ilustrações do painel de seção: mesma linguagem das casas (cores chapadas, lateral escura, sem gradientes).
   Cada seção é uma composição de tabuleiro, vértices, arestas e cavalos. */
window.Graphos = window.Graphos || {};

Graphos.arteSecao = (function () {
  function arestas(pts, lista, cor) {
    return lista.split(" ").map(function (l) {
      var a = pts[l[0]], b = pts[l[1]];
      var d = "M" + a[0] + " " + a[1] + "L" + b[0] + " " + b[1];
      return '<path d="' + d + '" transform="translate(0 3)" style="stroke:var(--painel-lado)" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="' + d + '" stroke="' + (cor || "#fff") + '" stroke-width="4" stroke-linecap="round"/>';
    }).join("");
  }
  function vertices(pts, ouro, r) {
    return pts.map(function (p, i) {
      var o = (ouro || "").indexOf(i) >= 0;
      return '<circle cx="' + p[0] + '" cy="' + (p[1] + 3.5) + '" r="' + r + '" fill="' + (o ? "#b5700a" : "#c3cbe0") + '"/>' +
        '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + (o ? "#ffd34d" : "#fff") + '"/>';
    }).join("");
  }
  /* Tabuleiro n×n em falso 3D; "furos" lista as casas removidas (linha e coluna). */
  function tabuleiro(n, furos) {
    var w = 42 / n, h = w * 0.55, s = "";
    for (var l = 0; l < n; l++) for (var c = 0; c < n; c++) {
      if ((furos || "").split(" ").indexOf("" + l + c) >= 0) continue;
      var x = 50 + (c - l) * w, y = 27 + (c + l) * h;
      var topo = "M" + x + " " + (y - h) + "l" + w + " " + h + "l" + -w + " " + h + "l" + -w + " " + -h + "Z";
      s += '<path d="M' + (x - w) + " " + y + "v6l" + w + " " + h + "l" + w + " " + -h + 'v-6Z" style="fill:var(--painel-lado)"/>' +
        '<path d="' + topo + '" style="fill:' + ((l + c) % 2 ? "var(--painel-luz)" : "#fff") + '"/>';
    }
    return s;
  }
  var REDE = [[16, 24], [46, 12], [82, 22], [30, 56], [70, 54]];
  var TRILHA = [[10, 58], [32, 40], [54, 52], [68, 24], [90, 14], [28, 14]];

  /* cavalo: função que devolve a peça já posicionada */
  return function (secao, cavalo) {
    var corpo = {
      fundamentos: function () { return arestas(REDE, "01 12 03 13 14 24 34") + vertices(REDE, [1], 7.5); },
      tabuleiro: function () { return tabuleiro(3) + cavalo(33, 2, 34); },
      xadrez: function () {
        var p = [[50, 27], [78, 42], [50, 58], [22, 42]];
        return tabuleiro(3) + arestas(p, "01 12 23 30 02") + vertices(p, [0], 5.5);
      },
      caminhos: function () { return arestas(TRILHA, "15 25", "#c3cbe0") + arestas(TRILHA, "01 12 23 34", "#ffd34d") + vertices(TRILHA, [0, 4], 7); },
      guarini: function () { return tabuleiro(3) + cavalo(14, 10, 30) + cavalo(56, 10, 30); },
      regulares: function () { return tabuleiro(4) + cavalo(10, 12, 24) + cavalo(38, 0, 24) + cavalo(66, 12, 24); },
      irregulares: function () { return tabuleiro(4, "11 12 30 03") + cavalo(34, 0, 30); },
      avancados: function () {
        return arestas(REDE, "01 12 03 34 24") + vertices(REDE, [], 6) +
          '<path d="M62 47l18 17" style="stroke:#b5700a" stroke-width="9" stroke-linecap="round"/>' +
          '<circle cx="50" cy="35" r="18" fill="#fff" fill-opacity=".22" stroke="#ffd34d" stroke-width="6"/>';
      }
    }[secao]();
    return '<svg viewBox="0 0 100 76" fill="none" aria-hidden="true" focusable="false">' + corpo + "</svg>";
  };
})();
