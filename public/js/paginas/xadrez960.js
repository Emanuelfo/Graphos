/* Xadrez 960 livre. Numeração e validade vêm de Graphos.fischer. */
(function () {
  document.body.classList.add("lab-tela");
  var c = document.getElementById("conteudo"), F = window.Graphos.fischer, pos, sel = null;
  var nomes = { R: ["♜", "Torre"], N: ["♞", "Cavalo"], B: ["♝", "Bispo"], Q: ["♛", "Dama"], K: ["♚", "Rei"] };
  var btn = function (k, v) { return '<button class="lab-btn" data-b="' + k + '">' + v + "</button>"; };
  c.innerHTML = '<div class="ex"><header class="ex-topo"><a class="ex-voltar" href="laboratorio.html" aria-label="Voltar ao Laboratório">←</a><h1>Xadrez 960</h1>' + btn("tela", "Apresentar") + '</header><div class="n960"></div>' +
    '<div class="ex-barra"><div class="ex-grupo tres">' + btn("ant", "Anterior") + btn("sorte", "Sortear") + btn("prox", "Próxima") + '</div><div class="ex-grupo dois"><input type="number" min="0" max="959" aria-label="Número da posição">' + btn("padrao", "Tradicional") + "</div></div>" +
    '<div class="ex-pe"><p class="ex-dica" aria-live="polite"></p><p class="ex-dica">Contagem: 4 × 4 (bispos) × 6 (dama) × 10 (cavalos) × 1 (torres e rei) = 960.</p></div></div>';
  var quadro = c.querySelector(".n960"), num = c.querySelector("input");
  function desenhar() {
    var n = F.toNumber(pos);
    quadro.innerHTML = pos.split("").map(function (p, i) { return '<button data-i="' + i + '" aria-pressed="' + (sel === i) + '" aria-label="Casa ' + (i + 1) + ": " + nomes[p][1] + '">' + nomes[p][0] + "</button>"; }).join("");
    num.value = n === null ? "" : n;
    c.querySelector(".ex-dica").textContent = n === null ? "Posição inválida: os bispos ficam em cores diferentes e o rei entre as torres." : "Posição válida, número " + n + ". Toque em duas peças para trocá-las.";
  }
  function ir(n) { var p = F.fromNumber(n); if (p) { pos = p; sel = null; desenhar(); } }
  num.addEventListener("change", function () { ir(+num.value); });
  c.addEventListener("click", function (e) {
    var i = e.target.dataset.i, b = e.target.dataset.b, n = F.toNumber(pos);
    if (i !== undefined) {
      i = +i;
      if (sel === null) sel = i; else { var a = pos.split(""), t = a[i]; a[i] = a[sel]; a[sel] = t; pos = a.join(""); sel = null; }
      desenhar();
    } else if (b === "ant") ir(((n === null ? 518 : n) + 959) % 960);
    else if (b === "prox") ir(((n === null ? 518 : n) + 1) % 960);
    else if (b === "sorte") ir(Math.floor(Math.random() * 960));
    else if (b === "padrao") ir(518);
    else if (b === "tela") { var ex = c.querySelector(".ex"), on = ex.classList.toggle("cheia"); e.target.textContent = on ? "Sair" : "Apresentar"; if (on && ex.requestFullscreen) ex.requestFullscreen().catch(function () {}); else if (!on && document.fullscreenElement) document.exitFullscreen(); }
  });
  document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement) { c.querySelector(".ex").classList.remove("cheia"); c.querySelector('[data-b="tela"]').textContent = "Apresentar"; } });
  ir(518);
})();
