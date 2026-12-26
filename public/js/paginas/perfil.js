/* Perfil: trajetória do estudante. Só lê jornada, atividade e carteira; não altera progresso nem recompensas. */
(function () {
  var G = window.Graphos, J = G.jornada, raiz = document.getElementById("conteudo");
  var todas = false;

  function quando(t) { return new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" }); }

  /* Progresso de cada conquista, apenas para exibição (quem concede é a jornada). */
  function progresso(a) {
    var fase = { "sem-saida": "4.5", "minimo-comprovado": "6.7", "previsao-certeira": "8.2", "guarini-resolvido": "5.3", "prova-de-impossivel": "8.6" }[a.id];
    var ids;
    var w = J.WORLDS.find(function (x) { return a.id === "mundo-" + ({ fundamentos: "vila", caminhos: "labirinto", guarini: "reino", avancados: "possibilidades" }[x.id] || x.id); });
    if (a.got) return null;
    if (fase) ids = [fase];
    else if (w) ids = w.fases;
    else if (a.id === "quatro-mundos") return [J.WORLDS.slice(0, 4).filter(function (x) { return x.fases.some(J.isDone); }).length, 4];
    else if (a.id === "jornada-completa") ids = J.PHASES.map(function (p) { return p.id; });
    else return [Math.min(J.doneCount(), 1), 1];
    return [ids.filter(function (id) { return J.isDone(id); }).length, ids.length];
  }

  function medalha(got) { return '<span class="medalha' + (got ? "" : " medalha--off") + '">' + G.icone(got ? "bandeira" : "cadeado", 26) + "</span>"; }

  function conquista(a) {
    var p = progresso(a);
    return '<li class="perfil-conquista">' + medalha(a.got) + "<div><h3>" + a.nome + "</h3><p>" + a.desc + "</p>" +
      (p ? '<div class="medidor"><progress max="' + p[1] + '" value="' + p[0] + '" aria-label="Progresso: ' + a.nome + '"></progress><span>' + p[0] + "/" + p[1] + "</span></div>"
        : '<p class="feita">' + G.icone("check", 16) + " Concluída" + (a.at > 86400000 ? " em " + quando(a.at) : "") + "</p>") + "</div></li>";
  }

  function atividades(ach) {
    var l = [];
    J.PHASES.forEach(function (p) {
      var t = J.doneAt(p.id);
      if (t > 86400000 && !J.isLegacy(p.id)) l.push({ t: t, i: "check", x: "Fase " + p.id + " concluída" });
    });
    ach.forEach(function (a) { if (a.got && a.at > 86400000) l.push({ t: a.at, i: "bandeira", x: "Conquista: " + a.nome }); });
    G.carteira.historico().forEach(function (tx) {
      var m = /^ofensiva:(\d+)$/.exec(tx.chave || "");
      if (m) l.push({ t: tx.t, i: "ranking", x: "Marco de " + m[1] + " dias de ofensiva" });
    });
    return l.sort(function (a, b) { return b.t - a.t; }).slice(0, 6);
  }

  /* Nome da conta confirmada pela sessão (G.conta). Sem conta, identificação genérica. */
  function identificar() {
    var conta = G.conta || {}, pessoa = conta.estado === "autenticado" && conta.usuario;
    document.getElementById("perfil-nome").textContent = pessoa ? pessoa.usuario : conta.estado === "visitante" ? "Visitante" : "";
    document.getElementById("perfil-papel").hidden = !pessoa;
  }

  function desenhar() {
    var r = J.summary(), of = G.atividade.ofensiva(), ach = J.achievements();
    var dias = Array.from(G.atividade.dias()).sort();
    var moedas = G.carteira.historico().reduce(function (s, x) { return s + (x.tipo === "credito" ? x.valor : 0); }, 0);
    var ganhas = ach.filter(function (a) { return a.got; }).sort(function (a, b) { return b.at - a.at; });
    var ordem = ganhas.concat(ach.filter(function (a) { return !a.got; }));
    var recentes = atividades(ach);
    var stats = [
      ["chama", of.atual, "Dias de ofensiva", "chama"],
      ["check", r.done + "/" + r.total, "Fases concluídas", "verde"],
      ["moeda", moedas, "GCoins conquistadas", "ouro"],
      ["bandeira", r.ach + "/" + r.achTotal, "Conquistas", "rosa"],
      ["livro", r.xp, "XP total", "azul"],
      ["lapis", of.recorde, "Recorde de dias", "chama"]
    ];
    raiz.innerHTML = '<div class="perfil"><div class="perfil__principal">' +
      '<header class="apresentacao"><div class="apresentacao__palco">' + G.cavaloSvg +
      '<div class="apresentacao__nome"><h1 id="perfil-nome"></h1><p id="perfil-papel">Estudante</p></div></div>' +
      '<div class="apresentacao__info"><p>' + (dias.length ? "Primeiro dia de estudo registrado: " + quando(dias[0].replace(/-/g, "/")) : "Sua trajetória começa na primeira fase.") + "</p>" +
      (r.next ? '<a class="botao" href="../index.html">' + (r.done ? "Continuar trilha" : "Começar trilha") + "</a>" : "") + "</div></header>" +
      '<section aria-labelledby="t-est"><h2 id="t-est">Estatísticas</h2><dl class="numeros">' + stats.map(function (s) {
        return '<div class="numero numero--' + s[3] + '">' + (s[0] === "chama" || s[0] === "moeda" ? G.barra[s[0]]() : G.icone(s[0], 26)) + "<dt>" + s[2] + "</dt><dd>" + s[1] + "</dd></div>";
      }).join("") + "</dl></section>" +
      '<section aria-labelledby="t-con"><div class="titulo"><h2 id="t-con">Conquistas</h2><button type="button" id="ver" aria-expanded="' + todas + '">' + (todas ? "Ver menos" : "Ver todas") + "</button></div>" +
      '<ul class="bloco">' + (todas ? ordem : ganhas.slice(0, 1).concat(ordem.slice(ganhas.length)).slice(0, 3)).map(conquista).join("") + "</ul></section></div>" +
      '<aside class="perfil__lado"><section class="bloco"><h2>Atividades recentes</h2>' +
      (recentes.length ? "<ul>" + recentes.map(function (a) {
        return '<li class="evento">' + G.icone(a.i, 20) + "<div>" + a.x + "<small>" + quando(a.t) + "</small></div></li>";
      }).join("") + "</ul>" : '<p class="mut">Conclua uma fase para ver sua atividade aqui.</p>') + "</section>" +
      '<section class="bloco"><h2>Em destaque</h2>' + (ganhas.length ? '<ul class="destaques">' + ganhas.slice(0, 3).map(function (a) {
        return "<li>" + medalha(true) + "<span>" + a.nome + "</span></li>";
      }).join("") + "</ul>" : '<p class="mut">Sua primeira conquista aparecerá aqui.</p>') + "</section></aside></div>";
    identificar();
    document.getElementById("ver").addEventListener("click", function () {
      todas = !todas; desenhar(); document.getElementById("ver").focus();
    });
  }

  desenhar();
  document.addEventListener("graphos:acesso", identificar);
  ["graphos:carteira", "graphos:atividade"].forEach(function (e) { document.addEventListener(e, desenhar); });
  window.addEventListener("storage", function (e) { if (e.key === J.KEY || e.key === null) { J.reload(); desenhar(); } });
})();
