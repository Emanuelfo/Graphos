/* Missões e desafio diário (missoes.html e desafio.html). */
(function () {
  var G = window.Graphos, J = G.jornada, M = window.GraphosMissoes, m = G.missoes;
  var R = window.GraphosEconomiaDados.RECOMPENSAS.missoes, raiz = document.getElementById("conteudo");
  var pagina = document.body.dataset.pagina, aviso = "";

  function data(k) { return k.split("-").reverse().join("/"); }
  function premio(v) { return '<span class="premio">' + (G.barra ? G.barra.moeda() : "") + "+" + v + "</span>"; }
  function barra(p, meta, nome) {
    p = Math.min(p, meta);
    return '<div class="medidor"><progress max="' + meta + '" value="' + p + '" aria-label="' + nome + '"></progress><span>' + p + "/" + meta + "</span></div>";
  }
  function falta(dias) {
    var agora = m.relogio() - 3 * 3600000, ms = dias * 86400000 - (agora % 86400000), h = Math.floor(ms / 3600000);
    return h >= 24 ? Math.floor(h / 24) + " d " + (h % 24) + " h" : h + " h " + Math.floor((ms % 3600000) / 60000) + " min";
  }
  function tabuleiro(x) {
    var h = '<div class="tabuleiro" style="--col:' + x.colunas + '" role="img" aria-label="Tabuleiro ' + x.linhas + " por " + x.colunas + '">';
    for (var v = 0; v < x.linhas * x.colunas; v++) {
      var tem = x.casas.indexOf(v) >= 0, escura = (Math.floor(v / x.colunas) + (v % x.colunas)) % 2;
      h += '<span class="' + (tem ? "casa-d" + (escura ? " casa-d--e" : "") : "") + '">' +
        (v === x.A ? G.cavaloSvg + "<b>A</b>" : v === x.B ? "<b>B</b>" : "") + "</span>";
    }
    return h + "</div>";
  }
  function resultado(h) { return !h ? "Não realizado" : h.ok === "dia" ? "Resolvido no dia" : h.ok ? "Resolvido na prática" : "Tentado"; }

  function historico(n, s) {
    var itens = [];
    for (var i = n; i >= M.deChave(window.GraphosMissoesDados.inicio); i--) {
      var k = M.chave(i), x = M.desafio(k);
      itens.push('<li><a href="desafio.html?d=' + k + '"><strong>' + data(k) + " · " + x.categoria + "</strong><small>" + resultado(s.des[k]) + "</small></a></li>");
    }
    return '<section class="bloco"><h2>Desafios anteriores</h2><ul class="historico">' + itens.slice(1, 6).join("") + "</ul>" +
      (itens.length > 6 ? '<details><summary>Ver todos</summary><ul class="historico">' + itens.slice(6).join("") + "</ul></details>" : "") + "</section>";
  }
  function conquistas() {
    var l = J.achievements().sort(function (a, b) { return b.got - a.got; });
    function li(a) {
      return '<li class="perfil-conquista conquista--lado' + (a.got ? " conquista--obtida" : "") + '"><span class="medalha' + (a.got ? "" : " medalha--off") + '">' +
        G.icone(a.got ? "check" : "cadeado", 22) + "</span><div><h3>" + a.nome + "</h3><p>" + a.desc + "</p></div></li>";
    }
    var cls = function (h) { return h.replace("perfil-conquista conquista--lado", "perfil-conquista conquista conquista--lado"); };
    return '<section class="bloco"><h2>Conquistas</h2><ul>' + l.slice(0, 3).map(li).map(cls).join("") + "</ul><details><summary>Ver todas</summary><ul>" +
      l.slice(3).map(li).map(cls).join("") + "</ul></details></section>";
  }

  function missoes() {
    var n = m.hoje(), ach = J.achievements();
    var topo = '<header class="cabecalho-pagina"><h1>Missões</h1><p>' + ach.filter(function (a) { return a.got; }).length + " de " + ach.length + " conquistas obtidas.</p></header>";
    var principal;
    if (n == null) {
      principal = '<section class="bloco" role="status"><h2>Data não confirmada</h2><p class="mut">' + aviso + '</p><button class="botao" type="button" id="tentar">Tentar de novo</button></section>';
    } else {
      var s = m.estado(), w = M.semanal(M.semana(n)), pw = m.progressoSemana(s, M.semana(n), w.id), x = M.desafio(M.chave(n)), h = s.des[x && x.data];
      principal = '<section class="semanal"><div class="semanal__topo"><div><h2>' + w.nome + "</h2><p>" + w.desc + "</p><small>Termina em " + falta(M.segunda(M.semana(n) + 1) - n) + "</small></div>" + G.cavaloSvg + "</div>" +
        '<div class="semanal__base">' + barra(pw, w.meta, w.nome) + premio(R.semanal) + (pw >= w.meta ? "<strong>Concluída</strong>" : "") + "</div></section>" +
        '<section><div class="titulo"><h2>Missões do dia</h2><small class="mut">Renovam em ' + falta(1) + '</small></div><ul class="bloco">' +
        M.diarias(n).map(function (d) {
          var p = m.progressoDia(s, n, d.id), ok = p >= d.meta;
          return '<li class="diaria"><span class="medalha' + (ok ? "" : " medalha--off") + '">' + G.icone(ok ? "check" : d.icone, 26) + "</span><div><h3>" + d.nome + '</h3><p class="mut">' + d.desc + "</p>" + barra(p, d.meta, d.nome) + "</div>" + premio(R.diaria) + "</li>";
        }).join("") + "</ul></section>" +
        (x ? '<section class="desafio">' + tabuleiro(x) + "<div><h2>Desafio Diário</h2><p>Nº " + x.numero + ", " + data(x.data) + "</p><p>" + x.categoria + ", nível " + x.nivel.toLowerCase() + "</p><p>" + x.pergunta + "</p>" + premio(R.desafio) +
          "<p><strong>" + resultado(h) + '</strong></p><a class="botao" href="desafio.html?d=' + x.data + '">' + (h && h.ok ? "Rever desafio" : "Resolver desafio") + "</a></div></section>" : "");
    }
    raiz.innerHTML = topo + '<div class="perfil"><div class="perfil__principal">' + principal + '</div><aside class="perfil__lado">' + conquistas() + (n == null ? "" : historico(n, m.estado())) + "</aside></div>";
  }

  function resolver() {
    var n = m.hoje(), pedido = new URLSearchParams(location.search).get("d");
    var valido = /^\d{4}-\d\d-\d\d$/.test(pedido || ""), k = valido ? pedido : n == null ? null : M.chave(n);
    if (k && n != null && M.deChave(k) > n) k = M.chave(n);
    var x = k && M.desafio(k), voltar = '<a class="voltar" href="missoes.html">' + G.icone("voltar", 18) + "Missões</a>";
    if (!x) { raiz.innerHTML = voltar + '<p class="aviso">' + (aviso || "Desafio indisponível.") + "</p>"; return; }
    var nota = n == null ? "Data não confirmada: pratique à vontade, mas nada será registrado nem pago." :
      M.deChave(k) === n ? "Desafio de hoje, vale " + R.desafio + " GCoins uma vez." : "Prática de um desafio anterior: sem GCoins do desafio.";
    raiz.innerHTML = voltar + '<header class="cabecalho-pagina"><h1>Desafio nº ' + x.numero + "</h1><p>" + data(k) + ". " + nota + "</p></header>" +
      '<section class="desafio desafio--jogo">' + tabuleiro(x) + '<div><p>O cavalo salta em L. Casas ausentes não fazem parte do grafo.</p><h2>' + x.pergunta + "</h2>" +
      '<form id="resposta"><label for="valor">Sua resposta</label><input id="valor" type="number" min="0" inputmode="numeric" required><button class="botao">Verificar</button></form><p id="retorno" role="status"></p></div></section>';
    document.getElementById("resposta").addEventListener("submit", function (e) {
      e.preventDefault();
      var r = m.responder(k, document.getElementById("valor").value);
      document.getElementById("retorno").textContent = r.certo ? "Correto!" : "Ainda não. Confira os saltos e tente de novo.";
    });
  }

  function desenhar() { (pagina === "desafio" ? resolver : missoes)(); }
  function carregar() {
    aviso = "Confirmando a data com o servidor…"; desenhar();
    m.pronto.then(function (ok) { aviso = ok ? "" : "Sem conexão com o servidor. Nenhuma recompensa é concedida até a data ser confirmada."; desenhar();
      if (ok && pagina !== "desafio") setInterval(function () { if (!document.querySelector("details[open]")) desenhar(); }, 60000);
    });
  }
  raiz.addEventListener("click", function (e) { if (e.target.id === "tentar") { m.pronto = m.sincronizar(); carregar(); } });
  carregar();
  if (pagina !== "desafio") {
    ["graphos:carteira", "graphos:jornada"].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(desenhar); }); });
  }
})();
