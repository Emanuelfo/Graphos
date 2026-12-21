/* Laboratório: lista os cinco módulos. */
(function () {
  var G = window.Graphos;
  document.getElementById("modulos").innerHTML = G.modulos.map(function (m) {
    return '<a class="cartao" href="' + m.arquivo + '">' +
      '<span class="cartao__icone">' + G.icone(m.icone, 22) + "</span>" +
      "<h2>" + m.titulo + "</h2><p>" + m.resumo + "</p>" +
      '<span class="modulo-card__estado">Em construção</span></a>';
  }).join("");
})();
