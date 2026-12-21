/* Home: trilha de aprendizagem com as 54 fases do Graphos.
   Interface apenas: seções, fases, XP e desbloqueio vêm do motor (Graphos.jornada); a aparência vem de dados/trilha.js. */
(function () {
  var G = window.Graphos, J = G.jornada, AP = G.apresentacaoTrilha;
  var alvo = document.getElementById("trilha");
  if (!J) { alvo.innerHTML = '<p class="vazio">Não foi possível carregar o motor da jornada.</p>'; return; }

  /* ---------- Layout (posições) ---------- */
  var itens = [], nos = [], y = 0, fimIrregular = 0;
  J.WORLDS.forEach(function (w) {
    var dest = AP.destaque[w.id];
    if (dest && dest.portal) { itens.push({ t: "portal", w: w, y: y, d: dest.portal }); y += AP.alturaPortal; }
    itens.push({ t: "banner", w: w, y: y }); y += AP.alturaBanner;
    var yn = y + AP.margemNo;
    w.fases.forEach(function (id, k) {
      nos.push({ id: id, w: w, k: k, x: AP.xs[k % AP.xs.length], y: yn });
      if (k < w.fases.length - 1) yn += AP.espaco;
    });
    y = yn + AP.margemFim;
    if (w.id === "irregulares") fimIrregular = y;
  });
  var altura = y + 24;

  var porId = {}; nos.forEach(function (n, i) { n.i = i; porId[n.id] = n; });

  /* ---------- Estado de cada fase ---------- */
  function estado(id) {
    var s = J.status(id);
    if (s === "done") return "concluido";
    if (s === "locked") return "bloqueado";
    var prox = J.next();
    return prox && prox.id === id ? "proximo" : "disponivel";
  }
  var rotuloEstado = { concluido: "concluída", proximo: "próxima", disponivel: "disponível", bloqueado: "bloqueada" };
  function tipo(p) { return AP.tipos[p.page] || { rotulo: "Atividade", icone: "lab" }; }
  function iconeNo(p, est) {
    if (est === "concluido") return G.casa.check(28);
    if (est === "bloqueado") return G.casa.cadeado(24);
    return G.icone(tipo(p).icone, 24);
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Peça de cavalo (indicador da fase atual) ---------- */
  var CAVALO = '<svg class="cavalo" viewBox="0 0 100 126" aria-hidden="true"><defs>' +
    '<clipPath id="cv-corpo"><path d="M31 98C30 85 40 77 49 68C54 63 54 59 52 55C46 60 39 59 34 63C29 70 22 72 17 66C13 61 14 56 18 51L33 33C36 26 41 22 48 19L51 5L60 16C76 21 85 38 83 57C81 75 70 83 71 98Z"/></clipPath><clipPath id="cv-base"><path d="M28 97h46c3 0 4 9 0 9H28c-4 0-3-9 0-9Z"/><path d="M26 106h50c3 3 6 5 6 9q-31 7-62 0c0-4 3-6 6-9Z"/></clipPath></defs>' +
    '<path d="M31 98C30 85 40 77 49 68C54 63 54 59 52 55C46 60 39 59 34 63C29 70 22 72 17 66C13 61 14 56 18 51L33 33C36 26 41 22 48 19L51 5L60 16C76 21 85 38 83 57C81 75 70 83 71 98Z" fill="#fff"/><path d="M28 97h46c3 0 4 9 0 9H28c-4 0-3-9 0-9Z" fill="#fff"/><path d="M26 106h50c3 3 6 5 6 9q-31 7-62 0c0-4 3-6 6-9Z" fill="#fff"/>' +
    '<g clip-path="url(#cv-corpo)"><path d="M59 0H100V126H71C63 96 67 60 59 0Z" fill="#d3d9e8"/></g>' +
    '<g clip-path="url(#cv-base)"><path d="M0 103H100V107H0ZM0 111H100V126H0Z" fill="#d3d9e8"/></g>' +
    '<path d="M58 22C72 33 75 53 64 76" fill="none" stroke="#c0c8db" stroke-width="3.6" stroke-linecap="round"/>' +
    '<circle cx="42" cy="36" r="3" fill="#39415c"/></svg>';

  /* A peça só se desloca quando a fase atual mudou desde a última visita */
  function mover() {
    var atual = alvo.querySelector(".no--cavalo"), antes = null;
    if (!atual) return;
    try { antes = localStorage.getItem("graphos.cavalo"); localStorage.setItem("graphos.cavalo", atual.dataset.id); } catch (e) { return; }
    var de = antes && antes !== atual.dataset.id && alvo.querySelector('.no[data-id="' + antes + '"]');
    if (!de || reduz() || !atual.animate) return;
    var a = de.getBoundingClientRect(), b = atual.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    atual.querySelector(".cavalo").animate([
      { transform: "translate(" + dx + "px," + dy + "px)" },
      { transform: "translate(" + dx / 2 + "px," + (dy / 2 - 28) + "px)" },
      { transform: "none" }
    ], { duration: 900, delay: 250, easing: "ease-in-out", fill: "backwards" });
  }

  /* ---------- Desenho ---------- */
  function desenhar() {
    var linhas = "";
    for (var i = 0; i < nos.length - 1; i++) {
      var a = nos[i], b = nos[i + 1];
      var cls = (J.isDone(a.id) ? "aresta--feita " : "") + (b.w.id === "irregulares" ? "aresta--irregular" : "");
      linhas += '<line class="' + cls + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
    }

    var cenario = "";
    itens.forEach(function (it) {
      var w = it.w, feitas = w.fases.filter(function (id) { return J.isDone(id); }).length;
      if (it.t === "portal") {
        cenario += '<div class="portal" style="top:' + it.y + 'px"><span class="portal__selo">' + esc(it.d.selo) + "</span><h2>" + esc(it.d.titulo) +
          "</h2><p>" + esc(it.d.texto) + "</p></div>";
      } else {
        cenario += '<section class="secao-banner secao-banner--' + w.id + '" data-secao="' + w.n + '" style="top:' + it.y + 'px">' +
          '<span class="secao-banner__n">Seção ' + w.n + "</span><h2>" + esc(w.nome) + "</h2><p>" + esc(w.resumo) + "</p>" +
          '<span class="secao-banner__prog" aria-label="' + feitas + " de " + w.fases.length + ' fases concluídas">' + feitas + "/" + w.fases.length + "</span></section>";
      }
    });

    /* Região tingida e casas removidas da seção 7 */
    var irr = AP.destaque.irregulares, fundo7 = "", fantasmas = "";
    var itemIrr = itens.filter(function (it) { return it.t === "portal"; })[0];
    if (irr && itemIrr) {
      fundo7 = '<div class="regiao-irregular" aria-hidden="true" style="top:' + itemIrr.y + "px;height:" + (fimIrregular - itemIrr.y) + 'px"></div>';
      if (irr.fantasmas) {
        nos.filter(function (n) { return n.w.id === "irregulares"; }).forEach(function (n) {
          if (n.k % 2 !== 0) return;
          var fx = n.x < 50 ? Math.min(n.x + 26, 92) : Math.max(n.x - 26, 8);
          fantasmas += '<span class="fantasma" aria-hidden="true" style="left:' + fx + "%;top:" + (n.y + 50) + 'px"></span>';
        });
      }
    }

    var botoes = nos.map(function (n) {
      var p = J.phase(n.id), est = estado(n.id), t = tipo(p);
      var entrada = AP.destaque.irregulares && AP.destaque.irregulares.entrada && n.w.id === "irregulares" && n.k === 0;
      var chamada = est === "proximo" ? '<span class="no__chamada">Começar</span>' : "";
      var proxima = J.next(), aqui = proxima ? proxima.id === n.id : n.i === nos.length - 1;
      return '<button class="no no--' + est + (aqui ? " no--cavalo" : "") + (n.i % 2 ? " no--escura" : "") + (entrada ? " no--entrada" : "") + '" type="button" data-id="' + n.id + '"' +
        (est === "bloqueado" ? ' aria-disabled="true"' : "") +
        ' style="left:' + n.x + "%;top:" + n.y + 'px" aria-label="Fase ' + n.id + ": " + esc(p.nome) + ", " + t.rotulo.toLowerCase() + ", " + rotuloEstado[est] +
        (entrada ? ", entrada das derivações irregulares" : "") + '">' + G.casa.svg() + (aqui ? CAVALO : '<span class="no__icone">' + iconeNo(p, est) + "</span>") + chamada + "</button>";
    }).join("");

    alvo.style.height = altura + "px";
    alvo.innerHTML = fundo7 + '<svg class="trilha__linhas" viewBox="0 0 100 ' + altura + '" preserveAspectRatio="none" aria-hidden="true">' + linhas + "</svg>" +
      cenario + fantasmas + botoes;
    mover();
    resumo();
    cabecalho();
  }
  function resumo() {
    var r = J.summary();
    document.getElementById("trilha-progresso").textContent = r.done + " de " + r.total + " fases · " + r.xp + " XP";
    var aviso = document.getElementById("trilha-aviso");
    if (aviso) aviso.hidden = J.persistent;
  }

  /* Cabeçalho fixo: mostra a seção que está na tela */
  var secaoAtual = 0;
  function cabecalho() {
    var h = document.querySelector(".trilha-cabecalho");
    var topo = (h ? h.offsetHeight : 0) + 8, baseY = alvo.getBoundingClientRect().top;
    var n = J.next(), atual = null;
    var banners = alvo.querySelectorAll(".secao-banner");
    for (var i = 0; i < banners.length; i++) {
      var r = banners[i].getBoundingClientRect();
      if (r.top <= topo + 40) atual = J.WORLDS[i];
    }
    if (!atual) atual = n ? J.world(n.world) : J.WORLDS[0];
    if (atual.n !== secaoAtual || !document.getElementById("trilha-nome").textContent) {
      secaoAtual = atual.n;
      document.getElementById("trilha-titulo").textContent = "Seção " + atual.n;
      document.getElementById("trilha-nome").textContent = atual.nome;
      document.body.dataset.secaoAtual = atual.id;
    }
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; cabecalho(); });
  }, { passive: true });

  /* ---------- Janela da fase ---------- */
  function fechar() { var a = alvo.querySelector(".fase-info"); if (a) a.remove(); }

  function abrir(id) {
    fechar();
    var p = J.phase(id), n = porId[id], est = estado(id), t = tipo(p);
    var feitas = J.have(id).length, total = p.needs.length;
    var situacao;
    if (est === "concluido") situacao = "Concluída" + (J.reviews(id) ? " · " + J.reviews(id) + " revisão(ões)" : "");
    else if (est === "bloqueado") {
      var falta = J.next() || J.missing(id)[0]; /* a trilha é linear: a primeira fase pendente é o que libera as demais */
      situacao = "Bloqueada. Conclua antes a fase " + falta.id + ": " + falta.nome + ".";
    } else situacao = (est === "proximo" ? "Próxima fase" : "Disponível") + (feitas ? " · " + feitas + " de " + total + " etapas feitas" : "");

    var corpo = est === "bloqueado" ? "" :
      "<dl><dt>Objetivo</dt><dd>" + esc(p.objetivo) + "</dd><dt>Atividade</dt><dd>" + esc(p.atividade) + "</dd><dt>Para concluir</dt><dd>" + esc(p.criterio) + "</dd></dl>";
    /* A atividade da fase abre em paginas/fases/ (o campo href dos dados usa o nome da atividade: "explorar.html?fase=3.1") */
    var acao = "";
    if (est === "proximo" || est === "disponivel")
      acao = '<a class="fase-info__acao" href="paginas/fases/' + esc(p.href) + '">' + (feitas ? "Continuar" : "Começar") + "</a>";
    else if (est === "concluido")
      acao = '<a class="fase-info__acao fase-info__acao--sec" href="paginas/fases/' + esc(p.href) + '">Revisar (não concede XP de novo)</a>';

    var el = document.createElement("div");
    el.className = "fase-info" + (n.w.id === "irregulares" ? " fase-info--irregular" : "");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "Fase " + id + ": " + p.nome);
    el.style.top = (n.y + 56) + "px";
    el.innerHTML = '<span class="fase-info__tipo">Fase ' + id + " · " + t.rotulo + " · " + p.xp + " XP</span><h3>" + esc(p.nome) + "</h3>" +
      '<p class="fase-info__situacao">' + situacao + "</p>" + corpo + acao;
    alvo.appendChild(el);
    el.scrollIntoView({ block: "nearest", behavior: reduz() ? "auto" : "smooth" });
  }

  function reduz() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  alvo.addEventListener("click", function (e) {
    var no = e.target.closest(".no");
    if (no) { abrir(no.dataset.id); return; }
    if (!e.target.closest(".fase-info")) fechar();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fechar(); });
  document.addEventListener("graphos:jornada", function () { fechar(); desenhar(); });

  desenhar();

  /* Abre já na fase recomendada (se houver progresso) */
  var prox = J.next();
  if (prox && J.doneCount() > 0) {
    var b = alvo.querySelector('.no[data-id="' + prox.id + '"]');
    if (b && b.scrollIntoView) b.scrollIntoView({ block: "center", behavior: "auto" });
  }
})();
