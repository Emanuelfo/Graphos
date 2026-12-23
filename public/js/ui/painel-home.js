/* Painel lateral da home. Só interface: missões, desafio, progresso e prêmios vêm de Graphos.missoes (nucleo/missoes.js). */
(function () {
  var G = window.Graphos, M = window.GraphosMissoes, m = G.missoes;
  var caixa = document.getElementById("painel-home"), corpo = document.getElementById("painel-home-corpo");
  if (!m || !caixa) return;
  var R = window.GraphosEconomiaDados.RECOMPENSAS.missoes, confirmando = true, anterior = "", relogio = null;

  function premio(v) { return '<span class="premio" aria-label="Vale ' + v + ' GCoins">' + (G.barra ? G.barra.moeda() : "") + "+" + v + "</span>"; }

  function missao(s, n, d) {
    var p = Math.min(m.progressoDia(s, n, d.id), d.meta), ok = p >= d.meta;
    return '<li class="missao' + (ok ? " missao--feita" : "") + '"><span class="missao__icone">' + G.icone(ok ? "check" : d.icone, 22) + "</span>" +
      '<div><h3>' + d.nome + "</h3><p>" + d.desc + '</p><div class="missao__barra"><progress max="' + d.meta + '" value="' + p +
      '" aria-label="' + d.nome + '"></progress><span>' + p + "/" + d.meta + "</span></div></div>" + premio(R.diaria) + "</li>";
  }

  function desenhar() {
    var n = m.hoje(), html, resumo = "";
    if (n == null) {
      html = '<section class="cartao-home" role="status"><h2>Missões diárias</h2><p class="mut">' +
        (confirmando ? "Confirmando a data com o servidor…" : "Não foi possível confirmar a data. Verifique sua conexão.") + "</p>" +
        (confirmando ? "" : '<button type="button" class="botao" data-tentar>Tentar de novo</button>') + "</section>";
    } else {
      var s = m.estado(), lista = M.diarias(n), x = M.desafio(M.chave(n));
      var feitas = lista.filter(function (d) { return m.progressoDia(s, n, d.id) >= d.meta; }).length;
      resumo = feitas + "/" + lista.length;
      html = '<section class="cartao-home"><div class="cartao-home__topo"><h2>Missões diárias</h2><a href="paginas/missoes.html">Ver todas</a></div><ul>' +
        lista.map(function (d) { return missao(s, n, d); }).join("") + "</ul></section>";
      if (x) {
        var h = s.des[x.data], certo = h && h.ok;
        html += '<section class="cartao-home desafio-home"><div class="cartao-home__topo"><h2>' + G.cavaloSvg + 'Desafio diário</h2>' + premio(R.desafio) + "</div>" +
          G.tabuleiroDesafio(x) + '<p class="desafio-home__nivel">' + x.categoria + ", nível " + x.nivel.toLowerCase() + "</p><p>" + x.pergunta + "</p>" +
          (certo ? '<p class="desafio-home__feito">Concluído hoje. Amanhã tem outro.</p>' : "") +
          '<a class="botao" href="paginas/desafio.html?d=' + x.data + '">' + (certo ? "Rever desafio" : h ? "Tentar de novo" : "Iniciar desafio") + "</a></section>";
      }
    }
    /* Só redesenha se algo mudou, para não perder o foco do teclado. */
    document.getElementById("painel-home-resumo").textContent = resumo;
    if (html !== anterior) corpo.innerHTML = anterior = html;
  }

  function aguardar() {
    confirmando = true; desenhar();
    m.pronto.then(function () { confirmando = false; desenhar();
      if (m.hoje() != null && !relogio) relogio = setInterval(desenhar, 60000); /* virada do dia */
    });
  }

  /* No desktop o painel fica sempre aberto; em telas menores começa recolhido para não empurrar a trilha. */
  var largo = window.matchMedia ? window.matchMedia("(min-width: 1180px)") : null;
  function ajustar() { caixa.open = !!(largo && largo.matches); }
  if (largo && largo.addEventListener) largo.addEventListener("change", ajustar);
  ajustar();

  corpo.addEventListener("click", function (e) { if (e.target.closest("[data-tentar]")) { m.pronto = m.sincronizar(); aguardar(); } });
  /* A fase é registrada depois de a data ser confirmada, por isso o redesenho espera por m.pronto. */
  ["graphos:jornada", "graphos:carteira"].forEach(function (ev) {
    document.addEventListener(ev, function () { m.pronto.then(function () { setTimeout(desenhar); }); });
  });
  window.addEventListener("storage", desenhar); /* progresso feito em outra aba */
  window.addEventListener("pageshow", desenhar); /* volta pelo botão do navegador */
  document.addEventListener("visibilitychange", function () { if (!document.hidden) m.pronto.then(desenhar); });
  aguardar();
})();
