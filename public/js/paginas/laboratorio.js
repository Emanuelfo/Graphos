/* Laboratório: bancadas por tema. Só aparecem como abríveis as atividades que existem. */
(function () {
  var G = window.Graphos, f = "fases/";
  function previa(p, a) {
    var s = p.split(" ").map(function (t) { return t.split(",").map(Number); });
    return '<svg class="lab-previa" viewBox="0 0 120 80" aria-hidden="true">' +
      a.split(" ").map(function (t) { var e = t.split("-"), u = s[e[0]], v = s[e[1]];
        return '<line x1="' + u[0] + '" y1="' + u[1] + '" x2="' + v[0] + '" y2="' + v[1] + '"/>'; }).join("") +
      s.map(function (v) { return '<circle cx="' + v[0] + '" cy="' + v[1] + '" r="8"/>'; }).join("") + "</svg>";
  }
  var el = document.getElementById("modulos");
  el.className = "lab";
  el.innerHTML =
    '<a class="lab-destaque" href="explorador-grafos.html">' + previa("18,40 45,14 45,66 80,40 106,18", "0-1 0-2 1-3 2-3 3-4 1-2") +
    "<span><h2>Explorador de Grafos</h2><p>Desenhe vértices e arestas e veja graus, componentes e caminhos de Euler mudarem na hora. Tem tela cheia para projetar.</p><b>Desenhar um grafo</b></span></a>" +
    '<a class="lab-destaque" href="sandbox-cavalos.html">' + previa("20,60 45,15 75,65 100,20", "0-1 1-2 2-3") + "<span><h2>Tabuleiro dos cavalos</h2><p>Escolha o tamanho, retire casas, posicione cavalos e veja o tabuleiro virar grafo.</p><b>Montar um tabuleiro</b></span></a>" +
    '<p class="lab-breve">Em construção: simulador de BFS e DFS. <a class="chip" href="laboratorio-xadrez.html">Outras atividades de xadrez</a></p>';
})();
