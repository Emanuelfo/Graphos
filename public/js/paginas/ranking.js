/* Ranking: lista pública (GET /api/ranking). Visitantes veem a lista, mas não têm posição. */
(function () {
  var G = window.Graphos;
  var alvo = document.getElementById("conteudo");
  alvo.innerHTML =
    '<header class="cabecalho-pagina"><h1>Ranking</h1>' +
    "<p>Vale o número de fases concluídas. No empate, a maior ofensiva; persistindo, a conta mais antiga.</p></header>" +
    '<div id="ranking" aria-live="polite"></div>' +
    '<p class="ranking__nota">O nome de usuário, as fases concluídas e a ofensiva de cada participante ficam visíveis para qualquer pessoa, inclusive visitantes.</p>';
  var area = document.getElementById("ranking");
  var visitante = false;

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function dias(n) { return n + (n === 1 ? " dia" : " dias"); }
  function fases(n) { return n + (n === 1 ? " fase" : " fases"); }

  function estado(titulo, texto) {
    var caixa = el("div", "vazio");
    caixa.append(el("h2", "", titulo), el("p", "", texto));
    return caixa;
  }

  function situacao(voce) {
    var caixa = el("section", "cartao ranking__voce");
    var link = null;
    if (visitante) {
      caixa.append(el("h2", "", "Entre para participar"), el("p", "", "Visitantes podem ver a lista, mas não têm posição no ranking."));
      link = ["Entrar ou criar conta", "paginas/entrar.html"];
    } else if (voce) {
      caixa.append(el("h2", "", "Sua posição: " + voce.posicao + "º"),
        el("p", "", fases(voce.fases) + " e ofensiva de " + dias(voce.ofensiva) + "."));
    } else {
      caixa.append(el("h2", "", "Comece a trilha para aparecer"), el("p", "", "Conclua sua primeira fase e você entra no ranking."));
      link = ["Iniciar a trilha", "index.html"];
    }
    if (link) {
      var a = el("a", "botao", link[0]);
      a.href = G.url(link[1]);
      caixa.append(a);
    }
    return caixa;
  }

  function tabela(linhas) {
    var t = el("table", "ranking__tabela");
    t.append(el("caption", "sr-only", "Os 50 primeiros colocados"));
    var cabeca = el("tr");
    ["Posição", "Usuário", "Fases", "Ofensiva"].forEach(function (nome) {
      var th = el("th", "", nome);
      th.scope = "col";
      cabeca.append(th);
    });
    var thead = el("thead"), tbody = el("tbody");
    thead.append(cabeca);
    linhas.forEach(function (l) {
      var tr = el("tr", l.voce ? "ranking__eu" : "");
      var posicao = el("td");
      posicao.append(el("span", "ranking__posicao" + (l.posicao <= 3 ? " ranking__posicao--topo" : ""), String(l.posicao)));
      var nome = el("td", "ranking__nome", l.usuario);
      if (l.voce) nome.append(el("span", "ranking__marca", "você"));
      tr.append(posicao, nome, el("td", "", String(l.fases)), el("td", "", dias(l.ofensiva)));
      tbody.append(tr);
    });
    t.append(thead, tbody);
    return t;
  }

  function carregar() {
    area.replaceChildren(estado("Carregando o ranking", "Só um instante."));
    var controle = new (window.AbortController || AbortController)();
    var prazo = setTimeout(function () { controle.abort(); }, 12000);
    return window.fetch("/api/ranking", { credentials: "same-origin", cache: "no-store", signal: controle.signal })
      .then(function (r) {
        if (!r.ok) throw new Error("resposta " + r.status);
        return r.json();
      })
      .then(function (d) {
        if (!d || !Array.isArray(d.top)) throw new Error("resposta inválida");
        area.replaceChildren(
          situacao(d.voce),
          d.top.length ? tabela(d.top) : estado("Ninguém no ranking ainda", "A primeira pessoa a concluir uma fase aparece aqui.")
        );
      })
      .catch(function () {
        var caixa = estado("Não foi possível carregar o ranking", "Confira sua conexão e tente de novo.");
        var botao = el("button", "botao", "Tentar de novo");
        botao.type = "button";
        botao.addEventListener("click", carregar);
        caixa.append(botao);
        area.replaceChildren(caixa);
      })
      .finally(function () { clearTimeout(prazo); });
  }

  /* Espera a sessão ser confirmada: até lá não se sabe se é visitante. */
  G.conta.pronto.then(function (acesso) {
    if (acesso !== "autenticado" && acesso !== "visitante") return;
    visitante = acesso === "visitante";
    carregar();
  });
})();
