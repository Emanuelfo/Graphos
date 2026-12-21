/* Página de módulo: monta o conteúdo a partir de Graphos.modulos e do data-modulo da página. */
(function () {
  var G = window.Graphos;
  var id = document.body.dataset.modulo;
  var m = G.modulos.filter(function (x) { return x.id === id; })[0];
  if (!m) return;

  document.title = m.titulo + " · Graphos";
  var outros = G.modulos.filter(function (x) { return x.id !== id; }).map(function (x) {
    return '<a class="chip" href="' + x.arquivo + '">' + x.titulo + "</a>";
  }).join("");

  document.getElementById("conteudo").innerHTML =
    '<a class="voltar" href="laboratorio.html">' + G.icone("voltar", 18) + "Laboratório</a>" +
    '<header class="modulo-hero"><span class="cartao__icone">' + G.icone(m.icone, 28) + "</span>" +
    "<div><h1>" + m.titulo + "</h1><p>" + m.resumo + "</p></div></header>" +
    '<div class="modulo-corpo">' +
    '<section class="bancada" aria-label="Área de trabalho"><h2>Área de trabalho</h2><p>A ferramenta deste módulo será construída aqui.</p></section>' +
    '<section><h2>O que este módulo permite</h2><ul class="capacidades" style="margin-top:12px">' +
    m.capacidades.map(function (c) { return "<li>" + c + "</li>"; }).join("") + "</ul>" +
    (m.ferramentas && m.ferramentas.length
      ? '<h3>Ferramentas já disponíveis</h3><p class="mut">Modo livre: sem XP e sem alterar a trilha.</p><div class="outros-modulos">' +
        m.ferramentas.map(function (f) { return '<a class="chip" href="' + f.href + '">' + f.nome + "</a>"; }).join("") + "</div>"
      : "") +
    "<h3>Outros módulos</h3><div class=\"outros-modulos\">" + outros + "</div></section></div>";
})();
