/* Configurações: as opções que o Graphos já suporta. Hoje: reduzir animações (js/nucleo/preferencias.js). */
(function () {
  var G = window.Graphos;
  var pref = G.preferencias;
  var ligado = pref ? pref.reduzirAnimacoes() : false;
  document.getElementById("conteudo").innerHTML =
    '<header class="cabecalho-pagina"><h1>Configurações</h1></header>' +
    '<div class="info">' +
    '<section class="cartao opcao"><div class="opcao__texto"><h2 id="op-motion">Reduzir animações</h2>' +
    "<p>Desliga transições e movimentos. Se isto estiver desligado, o Graphos segue a configuração do seu dispositivo.</p></div>" +
    '<button type="button" class="interruptor" id="motion" role="switch" aria-labelledby="op-motion" aria-checked="' + ligado + '"></button></section>' +
    '<a class="cartao" href="meu-espaco.html"><h2>Meu progresso e meus dados</h2>' +
    "<p>Exporte ou importe seu progresso no Meu Espaço. Seus dados ficam guardados neste navegador.</p></a>" +
    "</div>";
  var b = document.getElementById("motion");
  b.addEventListener("click", function () {
    if (!pref) return;
    var novo = b.getAttribute("aria-checked") !== "true";
    pref.definir("reduzirAnimacoes", novo);
    b.setAttribute("aria-checked", String(novo));
    pref.aplicar();
  });
})();
