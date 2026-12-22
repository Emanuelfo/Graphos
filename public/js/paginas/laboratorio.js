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
  function card(cat, href, pontos, lig, nome, texto, acao) {
    return '<section class="lab-cat"><h2>' + cat + '</h2><a class="lab-destaque" href="' + href + '">' + previa(pontos, lig) + "<span><h3>" + nome + "</h3><p>" + texto + "</p><b>" + acao + "</b></span></a></section>";
  }
  var el = document.getElementById("modulos");
  el.className = "lab";
  el.innerHTML =
    card("Investigação guiada", "experimento-guarini.html", "20,15 60,15 100,15 100,62 60,62 20,62", "0-1 1-2 2-3 3-4 4-5", "Cavalos de Guarini", "Crie sua variação do problema e investigue em seis etapas, do tabuleiro à solução.", "Abrir o experimento") +
    card("Construção de grafos", "explorador-grafos.html", "18,40 45,14 45,66 80,40 106,18", "0-1 0-2 1-3 2-3 3-4 1-2", "Explorador de Grafos", "Crie, mova e ligue vértices. Veja graus, componentes e caminhos de Euler.", "Desenhar um grafo") +
    card("Xadrez e movimentos", "sandbox-cavalos.html", "20,60 45,15 75,65 100,20", "0-1 1-2 2-3", "Tabuleiro de peças", "Cavalo, torre, bispo, rainha ou rei: movimentos, saltos mínimos e o grafo de cada peça.", "Montar um tabuleiro") +
    card("Algoritmos", "explorador-grafos.html?algo=1", "60,12 30,40 90,40 15,68 50,68", "0-1 0-2 1-3 1-4", "Buscas e caminhos", "Acompanhe BFS, DFS e caminho mínimo passo a passo, no exemplo ou no seu grafo.", "Rodar um algoritmo") +
    card("Aplicações", "explorador-grafos.html?rede=0", "20,20 60,20 100,20 40,60 80,60", "0-1 1-2 0-3 3-4 4-2", "Redes do mundo", "Abra redes prontas, retire ligações e veja o que se desconecta.", "Explorar uma rede") +
    card("Contagem", "xadrez960.html", "15,40 45,40 75,40 105,40", "0-1 1-2 2-3", "Xadrez 960", "Troque peças de lugar e descubra quais posições iniciais são válidas.", "Montar uma posição") +
    card("Hipóteses", "sandbox-cavalos.html?hip=1", "30,20 90,20 90,62 30,62", "0-1 1-2 2-3 3-0", "Teste de hipóteses", "Preveja ligações ou componentes de um tabuleiro e confira com o cálculo.", "Fazer um palpite");
})();
