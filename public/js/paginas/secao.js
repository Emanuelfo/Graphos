/* Ranking e Missões: estado vazio até receberem conteúdo. */
(function () {
  var G = window.Graphos;
  var s = G.secoes[document.body.dataset.secao];
  if (!s) return;
  document.title = s.titulo + " · Graphos";
  document.getElementById("conteudo").innerHTML =
    '<header class="cabecalho-pagina"><h1>' + s.titulo + "</h1></header>" +
    '<div class="vazio"><h2>Nada por aqui ainda</h2><p>' + s.texto + "</p></div>";
})();
