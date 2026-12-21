/* Missões: por enquanto, as conquistas do motor da jornada. Missões próprias poderão ser adicionadas depois. */
(function () {
  var G = window.Graphos, J = G.jornada;
  var lista = J.achievements();
  var obtidas = lista.filter(function (a) { return a.got; }).length;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  document.title = "Missões · Graphos";
  document.getElementById("conteudo").innerHTML =
    '<header class="cabecalho-pagina"><h1>Missões</h1><p>' + obtidas + " de " + lista.length + " conquistas obtidas. Elas se completam sozinhas conforme você avança na trilha.</p></header>" +
    '<ul class="conquistas">' + lista.map(function (a) {
      return '<li class="conquista' + (a.got ? " conquista--obtida" : "") + '"><span class="conquista__icone">' + G.icone(a.got ? "check" : "cadeado", 20) + "</span>" +
        "<div><h2>" + esc(a.nome) + "</h2><p>" + esc(a.desc) + "</p></div></li>";
    }).join("") + "</ul>";
})();
