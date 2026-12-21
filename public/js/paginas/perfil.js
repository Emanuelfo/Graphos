/* Perfil: porta de entrada para o Meu Espaço. */
(function () {
  var G = window.Graphos;
  document.getElementById("conteudo").innerHTML =
    '<header class="cabecalho-pagina"><h1>Perfil</h1></header>' +
    '<div class="grade"><a class="cartao" href="meu-espaco.html">' +
    '<span class="cartao__icone">' + G.icone("pasta", 22) + "</span>" +
    "<h2>Meu Espaço</h2><p>Seus experimentos salvos, histórico, grafos criados e descobertas.</p></a></div>";
})();
