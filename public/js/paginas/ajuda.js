/* Ajuda: como o Graphos funciona. Os números vêm dos dados reais (jornada e economia), não de texto copiado. */
(function () {
  var G = window.Graphos;
  var J = window.GraphosJornadaDados, E = window.GraphosEconomiaDados;
  var n = function (x) { return Number(x).toLocaleString("pt-BR"); };
  var R = E && E.RECOMPENSAS;
  var fases = J ? J.PHASES.length : "", secoes = J ? J.WORLDS.length : "";

  var linhas = "";
  if (R) {
    linhas += "<tr><th>Concluir uma fase (só na primeira vez)</th><td>" + n(R.fase) + "</td></tr>" +
      "<tr><th>Concluir uma seção</th><td>" + n(R.secao) + "</td></tr>" +
      "<tr><th>Concluir toda a trilha</th><td>" + n(R.mundo) + "</td></tr>";
    Object.keys(R.ofensiva).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) {
      linhas += "<tr><th>Ofensiva de " + n(d) + " dias</th><td>" + n(R.ofensiva[d]) + "</td></tr>";
    });
  }

  document.getElementById("conteudo").innerHTML =
    '<header class="cabecalho-pagina"><h1>Ajuda</h1><p>O essencial para usar o Graphos.</p></header>' +
    '<div class="info">' +
    '<section class="cartao"><h2>A trilha</h2><p>A trilha tem <strong>' + fases + " fases</strong> em <strong>" + secoes + " seções</strong>. " +
    "Cada fase só abre depois que você conclui a anterior, e uma fase é concluída quando você completa todas as etapas dela. " +
    "As ferramentas do Laboratório podem ser usadas à vontade e não contam como progresso.</p></section>" +
    '<section class="cartao"><h2>Ofensiva</h2><p>É o número de dias seguidos em que você avançou em alguma atividade da trilha. ' +
    "Se passar um dia inteiro sem estudar, a ofensiva volta a zero, mas os GCoins que você já ganhou continuam seus.</p></section>" +
    '<section class="cartao"><h2>GCoins</h2><p>GCoins são a moeda do Graphos e só se ganham estudando. Cada recompensa vale uma única vez: repetir uma fase não rende moedas.</p>' +
    '<table class="info__tabela"><tbody>' + linhas + "</tbody></table></section>" +
    '<section class="cartao"><h2>Seus dados</h2><p>Seu progresso, sua ofensiva e seus GCoins ficam guardados <strong>neste navegador</strong>. ' +
    "Trocar de navegador ou limpar os dados do site apaga essas informações. Para guardar uma cópia do progresso, use Exportar em " +
    '<a href="configuracoes.html">Configurações</a>.</p></section>' +
    "</div>";
})();
