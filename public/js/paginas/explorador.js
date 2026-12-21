/* Explorador de Grafos: grafo simples, não direcionado. */
(function () {
  var c = document.getElementById("conteudo");
  document.body.classList.add("lab-tela");
  c.innerHTML = '<div class="ex"><header class="ex-topo"><a class="ex-voltar" href="laboratorio.html" aria-label="Voltar ao Laboratório">←</a><h1>Explorador de Grafos</h1><button class="lab-btn" data-b="tela">Apresentar</button></header><div class="ex-barra"><div class="ex-grupo tres" role="group" aria-label="Ferramenta"><button class="lab-btn" data-b="v">Vértice</button><button class="lab-btn" data-b="a">Aresta</button><button class="lab-btn" data-b="x">Apagar</button></div><div class="ex-grupo dois" role="group" aria-label="Quadro"><button class="lab-btn" data-b="desfazer">Desfazer</button><button class="lab-btn" data-b="limpar">Reiniciar</button></div></div><svg class="ex-quadro" viewBox="0 0 100 80" aria-label="Quadro do grafo"></svg><div class="ex-pe"><p class="ex-dica" aria-live="polite"></p><dl class="ex-dados"></dl><a class="chip" href="fases/explorar.html?livre=1">Tabuleiro como grafo</a></div></div>';
  var caixa = c.querySelector(".ex"), svg = c.querySelector("svg"), modo = "v", sel = null, hist = [], g = { v: [], a: [], n: 0 };
  var dicas = { v: "Toque no quadro para criar um vértice.", a: "Toque em dois vértices para ligar ou desligar.", x: "Toque em um vértice ou aresta para apagar." };
  function salvar() { hist.push(JSON.stringify(g)); }
  function desenhar() {
    var p = {}, grau = {}, pai = {};
    g.v.forEach(function (v) { p[v.id] = v; grau[v.id] = 0; pai[v.id] = v.id; });
    function raiz(i) { return pai[i] === i ? i : (pai[i] = raiz(pai[i])); }
    g.a.forEach(function (e) { grau[e[0]]++; grau[e[1]]++; pai[raiz(e[0])] = raiz(e[1]); });
    var comp = g.v.filter(function (v) { return raiz(v.id) === v.id; }).length;
    var impares = g.v.filter(function (v) { return grau[v.id] % 2; }).length;
    var euler = !g.a.length ? "—" : new Set(g.a.map(function (e) { return raiz(e[0]); })).size > 1 || impares > 2 ? "não existe" : impares ? "trilha aberta" : "circuito";
    svg.innerHTML = g.a.map(function (e, i) {
      var u = p[e[0]], v = p[e[1]], d = 'x1="' + u.x + '" y1="' + u.y + '" x2="' + v.x + '" y2="' + v.y + '"';
      return '<g data-a="' + i + '"><line class="toque" ' + d + '/><line ' + d + "/></g>";
    }).join("") + g.v.map(function (v) {
      return '<g data-v="' + v.id + '" tabindex="0" role="button" aria-label="Vértice ' + v.id + ", grau " + grau[v.id] + '" class="' + (sel === v.id ? "sel" : "") +
        '"><circle cx="' + v.x + '" cy="' + v.y + '" r="4.5"/><text x="' + v.x + '" y="' + (v.y + 1.6) + '">' + grau[v.id] + "</text></g>";
    }).join("");
    c.querySelector(".ex-dados").innerHTML = [["Vértices", g.v.length], ["Arestas", g.a.length], ["Soma dos graus", 2 * g.a.length], ["Componentes", comp], ["Caminho de Euler", euler]]
      .map(function (d) { return "<div><dt>" + d[0] + "</dt><dd>" + d[1] + "</dd></div>"; }).join("");
    c.querySelector(".ex-dica").textContent = dicas[modo] + " O número em cada vértice é o grau.";
    caixa.querySelectorAll("[data-b]").forEach(function (b) { if (dicas[b.dataset.b]) b.setAttribute("aria-pressed", b.dataset.b === modo); });
  }
  function vertice(id) {
    if (modo === "x") { salvar(); g.v = g.v.filter(function (v) { return v.id !== id; }); g.a = g.a.filter(function (e) { return e.indexOf(id) < 0; }); }
    else if (modo === "a") {
      if (sel === null) sel = id;
      else { if (sel !== id) { salvar(); var i = g.a.findIndex(function (e) { return e.indexOf(sel) >= 0 && e.indexOf(id) >= 0; }); if (i < 0) g.a.push([sel, id]); else g.a.splice(i, 1); } sel = null; }
    }
    desenhar();
  }
  svg.addEventListener("click", function (ev) {
    var v = ev.target.closest("[data-v]"), a = ev.target.closest("[data-a]");
    if (v) return vertice(+v.dataset.v);
    if (modo === "x" && a) { salvar(); g.a.splice(+a.dataset.a, 1); }
    else if (modo === "v") {
      var q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
      salvar(); g.v.push({ id: ++g.n, x: Math.max(5, Math.min(95, q.x)), y: Math.max(5, Math.min(75, q.y)) });
    }
    desenhar();
  });
  svg.addEventListener("keydown", function (ev) {
    var v = ev.target.closest("[data-v]");
    if (v && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); vertice(+v.dataset.v); }
  });
  caixa.addEventListener("click", function (ev) {
    var b = ev.target.dataset.b; if (!b) return;
    sel = null;
    if (dicas[b]) modo = b;
    else if (b === "desfazer") { if (hist.length) g = JSON.parse(hist.pop()); }
    else if (b === "limpar") { salvar(); g = { v: [], a: [], n: 0 }; }
    else {
      var on = caixa.classList.toggle("cheia");
      ev.target.textContent = on ? "Sair da apresentação" : "Apresentar";
      if (on && caixa.requestFullscreen) caixa.requestFullscreen().catch(function () {});
      else if (!on && document.fullscreenElement) document.exitFullscreen();
    }
    desenhar();
  });
  document.addEventListener("fullscreenchange", function () {
    if (!document.fullscreenElement) { caixa.classList.remove("cheia"); caixa.querySelector('[data-b="tela"]').textContent = "Apresentar"; }
  });
  desenhar();
})();
