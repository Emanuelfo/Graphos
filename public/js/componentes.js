/* Componentes compartilhados: ícones, caminhos e navegação principal. */
(function () {
  var G = window.Graphos = window.Graphos || {};
  var raiz = document.body.dataset.raiz || "";

  G.url = function (caminho) { return raiz + caminho; };

  G.icone = function (nome, tamanho) {
    var t = tamanho || 24;
    return '<svg class="icone" width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (G.icones[nome] || "") + "</svg>";
  };

  G.abas = [
    { id: "home", rotulo: "Trilha", href: "index.html" },
    { id: "lab", rotulo: "Laboratório", href: "paginas/laboratorio.html" },
    { id: "ranking", rotulo: "Ranking", href: "paginas/ranking.html" },
    { id: "missoes", rotulo: "Missões", href: "paginas/missoes.html" },
    { id: "perfil", rotulo: "Perfil", href: "paginas/perfil.html" }
  ];

  function criarNavegacao() {
    var ativa = document.body.dataset.aba;
    var itens = G.abas.map(function (a) {
      var atual = a.id === ativa ? ' aria-current="page"' : "";
      return '<li><a class="nav__item" href="' + G.url(a.href) + '"' + atual + ">" +
        G.icone(a.id, 24) + '<span class="nav__rotulo">' + a.rotulo + "</span></a></li>";
    }).join("");

    var nav = document.createElement("nav");
    nav.className = "nav";
    nav.setAttribute("aria-label", "Navegação principal");
    nav.innerHTML =
      '<div class="nav__marca" aria-hidden="true">' +
      '<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round">' +
      '<path d="M6 7l16 6M22 13L8 22"/><circle cx="6" cy="7" r="3.5" fill="#fff"/><circle cx="22" cy="13" r="3.5" fill="#fff"/><circle cx="8" cy="22" r="3.5" fill="#fff"/></svg>' +
      "Graphos</div>" +
      '<ul class="nav__lista">' + itens + "</ul>";
    document.body.appendChild(nav);
  }

  /* Aviso curto (também usado pelo motor da jornada para anunciar fases e conquistas) */
  G.toast = function (msg) {
    var el = document.getElementById("msg");
    if (!el) {
      el = document.createElement("div");
      el.id = "msg";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(G.toast.t);
    G.toast.t = setTimeout(function () { el.style.display = "none"; }, 3800);
  };

  criarNavegacao();
})();
