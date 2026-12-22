/* Barra superior de indicadores: Ofensiva | GCoins | Mais. Presente em todas as páginas (css/barra-superior.css).
   Interface apenas: a ofensiva vem de Graphos.atividade (js/nucleo/atividade.js) e o saldo de Graphos.carteira
   (js/nucleo/carteira.js). Aqui nada é calculado nem guardado, só desenhado. Os ícones seguem a linguagem das casas
   da trilha (js/ui/casa.js): formas cheias de cor chapada, cantos arredondados e sombra dura embaixo, sem gradientes. */
(function () {
  var G = window.Graphos = window.Graphos || {};
  if (document.querySelector(".barra")) return;

  /* ---------- Ícones ---------- */
  var CHAMA_CORPO = "M16 2C16 2 6 10.5 6 19c0 6.1 4.5 11 10 11s10-4.9 10-11c0-4.2-2.3-7.6-4-9.7-.6 1.9-1.7 3.3-3 4.1C19.6 9.2 18 5 16 2Z";
  var CHAMA_MIOLO = "M16 17s-4.2 4-4.2 7.2c0 2.4 1.9 4.1 4.2 4.1s4.2-1.7 4.2-4.1C20.2 20.8 16 17 16 17Z";

  /* Chama: corpo, miolo e sombra dura. Cores por variável (acesa ou apagada), definidas em css/barra-superior.css. */
  function chama() {
    return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><g transform="translate(1.6 .6) scale(.9)">' +
      '<path d="' + CHAMA_CORPO + '" style="fill:var(--chama-lado)" transform="translate(0 2.6)"/>' +
      '<path d="' + CHAMA_CORPO + '" style="fill:var(--chama-corpo)"/>' +
      '<path d="' + CHAMA_MIOLO + '" style="fill:var(--chama-miolo)"/>' +
      '<path d="M11.2 15.4c-1 1.3-1.8 3-1.8 4.6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.6" stroke-linecap="round"/>' +
      "</g></svg>";
  }

  /* GCoin: moeda dourada de frente, com espessura (lateral mais escura) e a marca do Graphos (três vértices e duas
     arestas, a mesma da navegação) gravada na face. */
  function moeda() {
    var marca = '<path d="M11.6 10.6 20.4 14 12.6 19.6" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="11.6" cy="10.6" r="2.3"/><circle cx="20.4" cy="14" r="2.3"/><circle cx="12.6" cy="19.6" r="2.3"/>';
    return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
      '<circle cx="16" cy="18.2" r="13" style="fill:var(--ouro-lado)"/>' +
      '<circle cx="16" cy="15" r="13" style="fill:var(--ouro-aro)"/>' +
      '<circle cx="16" cy="15" r="10.2" style="fill:var(--ouro-face)"/>' +
      '<path d="M8.2 11.2A8.6 8.6 0 0 1 15 6.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>' +
      '<g style="fill:var(--ouro-relevo);stroke:var(--ouro-relevo)" transform="translate(0 .9)">' + marca + "</g>" +
      '<g style="fill:var(--ouro-marca);stroke:var(--ouro-marca)">' + marca + "</g></svg>";
  }

  function pontos() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="5.5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18.5" cy="12" r="2"/></svg>';
  }
  function seta(dir) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + (dir < 0 ? "m14.5 6-6 6 6 6" : "m9.5 6 6 6-6 6") + '"/></svg>';
  }
  function sacola() {
    return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>';
  }

  /* ---------- Utilidades ---------- */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function num(n) { return Number(n).toLocaleString("pt-BR"); }
  function dias(n) { return n === 1 ? "1 dia" : num(n) + " dias"; }
  var MESES = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
  var DATA = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
  var DIA_LONGO = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });
  var INICIAIS = ["D", "S", "T", "Q", "Q", "S", "S"];

  /* ---------- Dados (com valores seguros se um módulo não carregou) ---------- */
  function ofensiva() {
    try { if (G.atividade) return G.atividade.ofensiva(); } catch (e) { /* ignore */ }
    return { atual: 0, hoje: false, emRisco: false, recorde: 0, total: 0 };
  }
  function saldo() {
    try { if (G.carteira) return G.carteira.saldo(); } catch (e) { /* ignore */ }
    return 0;
  }

  /* ---------- Estrutura ---------- */
  var barra = document.createElement("div");
  barra.className = "barra";
  barra.setAttribute("role", "region");
  barra.setAttribute("aria-label", "Indicadores");
  barra.innerHTML =
    '<div class="barra__interno">' +
      '<button class="barra__item barra__item--ofensiva" type="button" id="barra-ofensiva" aria-haspopup="dialog" aria-expanded="false" aria-controls="painel-ofensiva">' +
        '<span class="barra__icone">' + chama() + '</span><span class="barra__num" data-v="ofensiva"></span></button>' +
      '<button class="barra__item barra__item--gcoins" type="button" id="barra-gcoins" aria-haspopup="dialog" aria-expanded="false" aria-controls="painel-gcoins">' +
        '<span class="barra__icone">' + moeda() + '</span><span class="barra__num" data-v="gcoins"></span></button>' +
      '<button class="barra__item barra__item--mais" type="button" id="barra-mais" aria-haspopup="dialog" aria-expanded="false" aria-controls="painel-mais" aria-label="Mais opções">' +
        '<span class="barra__circulo">' + pontos() + "</span></button>" +
    "</div>" +
    '<div class="barra__veu" hidden></div>' +
    '<div class="painel-barra" id="painel-ofensiva" role="dialog" aria-label="Ofensiva" tabindex="-1" hidden></div>' +
    '<div class="painel-barra" id="painel-gcoins" role="dialog" aria-label="GCoins" tabindex="-1" hidden></div>' +
    '<div class="painel-barra painel-barra--menu" id="painel-mais" role="dialog" aria-label="Mais opções" tabindex="-1" hidden></div>';
  document.body.insertBefore(barra, document.body.firstChild);

  var veu = barra.querySelector(".barra__veu");
  var botoes = { ofensiva: barra.querySelector("#barra-ofensiva"), gcoins: barra.querySelector("#barra-gcoins"), mais: barra.querySelector("#barra-mais") };
  var paineis = { ofensiva: barra.querySelector("#painel-ofensiva"), gcoins: barra.querySelector("#painel-gcoins"), mais: barra.querySelector("#painel-mais") };
  var aberto = null;
  var mesVisto = null; /* { ano, mes } do calendário da ofensiva */

  /* ---------- Indicadores ---------- */
  function indicadores() {
    var o = ofensiva(), s = saldo();
    botoes.ofensiva.querySelector("[data-v]").textContent = num(o.atual);
    botoes.ofensiva.classList.toggle("barra__item--apagada", !o.hoje);
    botoes.ofensiva.setAttribute("aria-label", "Ofensiva: " + dias(o.atual) + (o.hoje ? ". Você já estudou hoje." : o.atual ? ". Estude hoje para mantê-la." : ". Estude hoje para começar."));
    botoes.gcoins.querySelector("[data-v]").textContent = num(s);
    botoes.gcoins.setAttribute("aria-label", "GCoins: " + num(s));
  }

  /* ---------- Painel da ofensiva ---------- */
  function hojeData() { var k = G.atividade ? G.atividade.hoje() : null; return k ? new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10), 12) : new Date(); }

  function calendario() {
    if (!G.atividade) return "";
    var h = hojeData();
    if (!mesVisto) mesVisto = { ano: h.getFullYear(), mes: h.getMonth() };
    var primeiro = null;
    G.atividade.dias().forEach(function (k) { if (!primeiro || k < primeiro) primeiro = k; });
    var minimo = primeiro ? { ano: +primeiro.slice(0, 4), mes: +primeiro.slice(5, 7) - 1 } : { ano: h.getFullYear(), mes: h.getMonth() };
    var idx = function (m) { return m.ano * 12 + m.mes; };
    var ehAtual = idx(mesVisto) >= idx({ ano: h.getFullYear(), mes: h.getMonth() });
    var ehPrimeiro = idx(mesVisto) <= idx(minimo);
    var titulo = MESES.format(new Date(mesVisto.ano, mesVisto.mes, 1, 12));
    var celulas = G.atividade.mes(mesVisto.ano, mesVisto.mes).map(function (c) {
      if (!c) return '<span class="cal__dia cal__dia--vazio" aria-hidden="true"></span>';
      var rotulo = DIA_LONGO.format(new Date(+c.chave.slice(0, 4), +c.chave.slice(5, 7) - 1, c.dia, 12)) + ": " + (c.estudou ? "estudou" : c.futuro ? "ainda não chegou" : c.hoje ? "ainda sem estudo hoje" : "sem estudo");
      return '<span class="cal__dia' + (c.estudou ? " cal__dia--estudou" : "") + (c.hoje ? " cal__dia--hoje" : "") + (c.futuro ? " cal__dia--futuro" : "") + '" role="img" aria-label="' + esc(rotulo) + '">' + c.dia + "</span>";
    }).join("");
    return '<section class="cal" aria-labelledby="cal-titulo">' +
      '<div class="cal__nav"><button class="cal__seta" type="button" data-mes="-1" aria-label="Mês anterior"' + (ehPrimeiro ? " disabled" : "") + ">" + seta(-1) + "</button>" +
      '<h3 id="cal-titulo" class="cal__titulo">' + esc(titulo) + "</h3>" +
      '<button class="cal__seta" type="button" data-mes="1" aria-label="Próximo mês"' + (ehAtual ? " disabled" : "") + ">" + seta(1) + "</button></div>" +
      '<div class="cal__semana" aria-hidden="true">' + INICIAIS.map(function (i) { return "<span>" + i + "</span>"; }).join("") + "</div>" +
      '<div class="cal__grade">' + celulas + "</div></section>";
  }

  function painelOfensiva() {
    var o = ofensiva();
    var msg = o.hoje
      ? "Você estudou hoje. Volte amanhã para chegar a " + dias(o.atual + 1) + "."
      : o.atual
        ? "Estude hoje para manter a ofensiva de " + dias(o.atual) + "."
        : "Conclua uma atividade da trilha hoje para começar sua ofensiva.";
    paineis.ofensiva.className = "painel-barra painel-barra--ofensiva" + (o.hoje ? "" : " painel-barra--apagada");
    paineis.ofensiva.innerHTML =
      '<div class="painel__topo"><span class="painel__icone">' + chama() + '</span><div><p class="painel__numero">' + dias(o.atual) + '</p><p class="painel__sub">de ofensiva</p></div></div>' +
      '<p class="painel__texto">' + esc(msg) + "</p>" + calendario() +
      '<dl class="painel__stats"><div><dt>Maior ofensiva</dt><dd>' + dias(o.recorde) + "</dd></div><div><dt>Dias de estudo</dt><dd>" + num(o.total) + "</dd></div></dl>";
  }

  /* ---------- Painel dos GCoins ---------- */
  function painelGcoins() {
    var tx = G.carteira ? G.carteira.historico(30) : [];
    var lista = tx.length
      ? '<ul class="extrato">' + tx.map(function (x) {
          var cred = x.tipo === "credito";
          return '<li class="extrato__linha"><div><p class="extrato__motivo">' + esc(x.motivo) + '</p><p class="extrato__data">' + DATA.format(new Date(x.t)) + "</p></div>" +
            '<span class="extrato__valor extrato__valor--' + x.tipo + '">' + (cred ? "+" : "−") + num(x.valor) + '<span class="sr-only"> GCoins</span></span></li>';
        }).join("") + "</ul>"
      : '<p class="painel__vazio">Nenhuma transação ainda. Quando você ganhar ou gastar GCoins, o histórico aparece aqui.</p>';
    paineis.gcoins.className = "painel-barra painel-barra--gcoins";
    paineis.gcoins.innerHTML =
      '<div class="painel__topo"><span class="painel__icone">' + moeda() + '</span><div><p class="painel__numero">' + num(saldo()) + '</p><p class="painel__sub">GCoins</p></div></div>' +
      '<section aria-labelledby="gc-hist"><h3 id="gc-hist" class="painel__titulo">Histórico</h3>' + lista + "</section>" +
      '<div class="loja" aria-disabled="true"><span class="loja__icone">' + sacola() + '</span><span class="loja__nome">Loja do Graphos</span><span class="loja__selo">Em breve</span></div>';
  }

  /* ---------- Menu Mais: apenas Configurações, Ajuda e Sair da conta ---------- */
  function painelMais() {
    var link = function (rotulo, icone, arquivo) {
      var href = G.url ? G.url("paginas/" + arquivo) : "#";
      return '<li><a class="menu__item" href="' + esc(href) + '"><span class="menu__icone">' + (G.icone ? G.icone(icone, 22) : "") + "</span>" + rotulo + "</a></li>";
    };
    /* Conectado: "Sair da conta". Visitante (conta.js presente, sem sessão): "Entrar na conta". */
    var podeSair = !!(G.conta && typeof G.conta.sair === "function");
    var botao = '<button class="menu__item' + (podeSair ? "" : " menu__item--inativo") + '" type="button" id="menu-sair"' + (podeSair ? "" : ' aria-disabled="true"') + ">" +
      '<span class="menu__icone">' + (G.icone ? G.icone("sair", 22) : "") + "</span>Sair da conta" + (podeSair ? "" : '<span class="menu__selo">Em breve</span>') + "</button>";
    var sair = !podeSair && G.conta
      ? link("Entrar na conta", "sair", "entrar.html").replace("<li>", '<li class="menu__separador">')
      : '<li class="menu__separador">' + botao + "</li>";
    paineis.mais.className = "painel-barra painel-barra--menu";
    paineis.mais.innerHTML = '<ul class="menu">' + link("Configurações", "engrenagem", "configuracoes.html") + link("Ajuda", "ajuda", "ajuda.html") + sair + "</ul>";
  }

  var desenhar = { ofensiva: painelOfensiva, gcoins: painelGcoins, mais: painelMais };

  /* ---------- Abrir e fechar ---------- */
  function abrir(nome) {
    if (aberto === nome) return fechar(true);
    if (aberto) fechar(false);
    if (nome === "ofensiva") mesVisto = null;
    desenhar[nome]();
    paineis[nome].hidden = false;
    veu.hidden = false;
    botoes[nome].setAttribute("aria-expanded", "true");
    aberto = nome;
    var primeiro = nome === "mais" ? paineis.mais.querySelector("a") : null;
    (primeiro || paineis[nome]).focus({ preventScroll: true });
  }
  function fechar(devolverFoco) {
    if (!aberto) return;
    var nome = aberto;
    paineis[nome].hidden = true;
    veu.hidden = true;
    botoes[nome].setAttribute("aria-expanded", "false");
    aberto = null;
    if (devolverFoco) botoes[nome].focus({ preventScroll: true });
  }

  Object.keys(botoes).forEach(function (n) {
    botoes[n].addEventListener("click", function () { abrir(n); });
  });
  paineis.mais.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#menu-sair");
    if (!b || b.getAttribute("aria-disabled") === "true") return;
    fechar(false);
    G.conta.sair();
  });
  document.addEventListener("graphos:acesso", function () {
    if (aberto === "mais") painelMais();
  });
  veu.addEventListener("click", function () { fechar(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && aberto) { e.preventDefault(); fechar(true); }
  });
  paineis.ofensiva.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-mes]");
    if (!b || b.disabled) return;
    var d = new Date(mesVisto.ano, mesVisto.mes + Number(b.dataset.mes), 1, 12);
    mesVisto = { ano: d.getFullYear(), mes: d.getMonth() };
    painelOfensiva();
    var novo = paineis.ofensiva.querySelector('[data-mes="' + b.dataset.mes + '"]');
    (novo && !novo.disabled ? novo : paineis.ofensiva.querySelector(".cal__titulo") || paineis.ofensiva).focus({ preventScroll: true });
  });

  /* ---------- Sincronização ---------- */
  function atualizar() {
    indicadores();
    if (aberto && aberto !== "mais") {
      var foco = document.activeElement;
      var dentro = foco && paineis[aberto].contains(foco);
      desenhar[aberto]();
      if (dentro) paineis[aberto].focus({ preventScroll: true });
    }
  }
  ["graphos:jornada", "graphos:atividade", "graphos:carteira"].forEach(function (ev) { document.addEventListener(ev, atualizar); });
  window.addEventListener("storage", function (e) {
    /* Os módulos recarregam seus dados no mesmo evento; este atualiza depois deles. */
    setTimeout(atualizar, 0);
  });
  /* Virada do dia com a página aberta, e volta à aba depois de um tempo. */
  document.addEventListener("visibilitychange", function () { if (!document.hidden) atualizar(); });
  window.addEventListener("focus", atualizar);

  indicadores();
  G.barra = { atualizar: atualizar, abrir: abrir, fechar: fechar, chama: chama, moeda: moeda };
})();
