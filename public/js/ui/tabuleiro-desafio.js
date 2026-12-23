/* Desenho do tabuleiro de um desafio (usado na home, em Missões e no Desafio). */
(function () {
  var G = window.Graphos;
  function tabuleiro(x) {
    var h = '<div class="tabuleiro" style="--col:' + x.colunas + '" role="img" aria-label="Tabuleiro ' + x.linhas + " por " + x.colunas + '">';
    for (var v = 0; v < x.linhas * x.colunas; v++) {
      var tem = x.casas.indexOf(v) >= 0, escura = (Math.floor(v / x.colunas) + (v % x.colunas)) % 2;
      h += '<span class="' + (tem ? "casa-d" + (escura ? " casa-d--e" : "") : "") + '">' +
        (v === x.A ? G.cavaloSvg + "<b>A</b>" : v === x.B ? "<b>B</b>" : "") + "</span>";
    }
    return h + "</div>";
  }
  G.tabuleiroDesafio = tabuleiro;
})();
