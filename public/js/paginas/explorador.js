/* Explorador de Grafos: grafo simples, não direcionado. */
(function () {
  var c = document.getElementById("conteudo");
  document.body.classList.add("lab-tela");
  c.innerHTML = '<div class="ex"><header class="ex-topo"><a class="ex-voltar" href="laboratorio.html" aria-label="Voltar ao Laboratório">←</a><h1>Explorador de Grafos</h1><button class="lab-btn" data-b="tela">Apresentar</button></header><div class="ex-barra"><div class="ex-grupo quatro" role="group" aria-label="Ferramenta"><button class="lab-btn" data-b="v">Vértice</button><button class="lab-btn" data-b="a">Aresta</button><button class="lab-btn" data-b="m">Mover</button><button class="lab-btn" data-b="x">Apagar</button></div><div class="ex-grupo dois" role="group" aria-label="Quadro"><button class="lab-btn" data-b="desfazer">Desfazer</button><button class="lab-btn" data-b="limpar">Reiniciar</button></div><div class="ex-grupo quatro" role="group" aria-label="Algoritmo"><select data-alg aria-label="Algoritmo"><option value="bfs">BFS</option><option value="dfs">DFS</option><option value="min">Rota</option></select><button class="lab-btn" data-b="ant">Voltar</button><button class="lab-btn" data-b="prox">Passo</button><button class="lab-btn" data-b="play">Rodar</button></div></div><svg class="ex-quadro" viewBox="0 0 100 80" aria-label="Quadro do grafo"></svg><div class="ex-pe"><p class="ex-dica" aria-live="polite"></p><dl class="ex-dados"></dl></div></div>';
  var caixa = c.querySelector(".ex"), svg = c.querySelector("svg"), modo = "v", sel = null, hist = [], g = { v: [], a: [], n: 0 };
  var dicas = { v: "Toque no quadro para criar um vértice.", a: "Toque em dois vértices para ligar ou desligar.", x: "Toque em um vértice ou aresta para apagar.", m: "Toque em um vértice e depois no novo lugar." };
  var alg = "bfs", ini = null, fim = null, k = 1, relogio = null;
  function parar() { clearInterval(relogio); relogio = null; }
  /* Percurso a partir da origem: ordem de visita e pai de cada vértice. */
  function percurso() {
    var viz = function (u) { return g.a.filter(function (e) { return e.indexOf(u) >= 0; }).map(function (e) { return e[0] === u ? e[1] : e[0]; }).sort(function (a, b) { return a - b; }); };
    var ordem = [], pai = {}, visto = {};
    if (!g.v.some(function (v) { return v.id === ini; })) return { ordem: ordem, pai: pai };
    if (alg === "dfs") (function d(u) { visto[u] = 1; ordem.push(u); viz(u).forEach(function (v) { if (!visto[v]) { pai[v] = u; d(v); } }); })(ini);
    else { ordem = [ini]; visto[ini] = 1; for (var i = 0; i < ordem.length; i++) viz(ordem[i]).forEach(function (v) { if (!visto[v]) { visto[v] = 1; pai[v] = ordem[i]; ordem.push(v); } }); }
    if (alg === "min" && fim !== null) { var c = []; if (visto[fim]) for (var u = fim; u !== undefined; u = pai[u]) c.unshift(u); ordem = c; }
    return { ordem: ordem, pai: pai };
  }
  function salvar() { hist.push(JSON.stringify(g)); }
  function desenhar() {
    var p = {}, grau = {}, pai = {};
    g.v.forEach(function (v) { p[v.id] = v; grau[v.id] = 0; pai[v.id] = v.id; });
    function raiz(i) { return pai[i] === i ? i : (pai[i] = raiz(pai[i])); }
    g.a.forEach(function (e) { grau[e[0]]++; grau[e[1]]++; pai[raiz(e[0])] = raiz(e[1]); });
    var comp = g.v.filter(function (v) { return raiz(v.id) === v.id; }).length;
    var impares = g.v.filter(function (v) { return grau[v.id] % 2; }).length;
    var euler = !g.a.length ? "—" : new Set(g.a.map(function (e) { return raiz(e[0]); })).size > 1 || impares > 2 ? "não existe" : impares ? "trilha aberta" : "circuito";
    var r = percurso(), passo = r.ordem.slice(0, k);
    function foi(a, b) { return passo.indexOf(a) >= 0 && passo.indexOf(b) >= 0 && (r.pai[a] === b || r.pai[b] === a); }
    svg.innerHTML = g.a.map(function (e, i) {
      var u = p[e[0]], v = p[e[1]], d = 'x1="' + u.x + '" y1="' + u.y + '" x2="' + v.x + '" y2="' + v.y + '"';
      return '<g data-a="' + i + '" class="' + (foi(e[0], e[1]) ? "arv" : "") + '"><line class="toque" ' + d + '/><line ' + d + "/></g>";
    }).join("") + g.v.map(function (v) {
      return '<g data-v="' + v.id + '" tabindex="0" role="button" aria-label="Vértice ' + v.id + ", grau " + grau[v.id] + '" class="' + (sel === v.id ? "sel" : passo.indexOf(v.id) >= 0 ? "vis" : "") +
        '"><circle cx="' + v.x + '" cy="' + v.y + '" r="4.5"/><text x="' + v.x + '" y="' + (v.y + 1.6) + '">' + grau[v.id] + "</text>" + (v.nome ? '<text class="nome" x="' + v.x + '" y="' + (v.y + 8.5) + '">' + v.nome + "</text>" : "") + "</g>";
    }).join("");
    c.querySelector(".ex-dados").innerHTML = [["Vértices", g.v.length], ["Arestas", g.a.length], ["Soma dos graus", 2 * g.a.length], ["Componentes", comp], ["Caminho de Euler", euler]]
      .map(function (d) { return "<div><dt>" + d[0] + "</dt><dd>" + d[1] + "</dd></div>"; }).join("");
    c.querySelector(".ex-dica").textContent = modo !== "al" ? dicas[modo] + " O número no vértice é o grau." : ini === null ? "Toque no vértice de origem." : alg === "min" && fim === null ? "Toque no vértice de destino." : r.ordem.length ? "Ordem: " + passo.join(" → ") + " (" + passo.length + " de " + r.ordem.length + ")" : "Não há caminho entre esses vértices.";
    caixa.querySelectorAll("[data-b]").forEach(function (b) { if (dicas[b.dataset.b]) b.setAttribute("aria-pressed", b.dataset.b === modo); });
  }
  function vertice(id) {
    if (modo === "al") { if (ini === null || alg !== "min" || fim !== null) { ini = id; fim = null; } else fim = id; k = 1; }
    else if (modo === "m") sel = sel === id ? null : id;
    else if (modo === "x") { salvar(); g.v = g.v.filter(function (v) { return v.id !== id; }); g.a = g.a.filter(function (e) { return e.indexOf(id) < 0; }); }
    else if (modo === "a") {
      if (sel === null) sel = id;
      else { if (sel !== id) { salvar(); var i = g.a.findIndex(function (e) { return e.indexOf(sel) >= 0 && e.indexOf(id) >= 0; }); if (i < 0) g.a.push([sel, id]); else g.a.splice(i, 1); } sel = null; }
    }
    desenhar();
  }
  svg.addEventListener("click", function (ev) {
    var v = ev.target.closest("[data-v]"), a = ev.target.closest("[data-a]");
    if (v) return vertice(+v.dataset.v);
    if (modo === "m" && sel !== null) { var m = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()); salvar(); g.v.forEach(function (w) { if (w.id === sel) { w.x = Math.max(5, Math.min(95, m.x)); w.y = Math.max(5, Math.min(75, m.y)); } }); sel = null; }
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
    if (b === "ant" || b === "prox" || b === "play") {
      var tocando = relogio; parar(); if (modo !== "al") { modo = "al"; ini = fim = null; k = 1; }
      var n = percurso().ordem.length;
      if (b !== "play") k = Math.max(1, Math.min(n, k + (b === "prox" ? 1 : -1)));
      else if (!tocando && n) { if (k >= n) k = 1; relogio = setInterval(function () { if (++k >= n) { parar(); desenhar(); } desenhar(); }, 900); }
      return desenhar();
    }
    parar();
    if (dicas[b]) { modo = b; ini = fim = null; }
    else if (b === "desfazer") { if (hist.length) g = JSON.parse(hist.pop()); }
    else if (b === "limpar") { salvar(); g = { v: [], a: [], n: 0 }; if (rede !== null) carregar(rede); }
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
  c.querySelector("[data-alg]").addEventListener("change", function (e) { parar(); alg = e.target.value; modo = "al"; ini = fim = null; k = 1; desenhar(); });
  if (/algo=1/.test(location.search)) {
    [[15,40],[35,18],[35,62],[58,40],[80,20],[82,62]].forEach(function (q) { g.v.push({ id: ++g.n, x: q[0], y: q[1] }); });
    g.a = [[1,2],[1,3],[2,4],[3,4],[4,5],[4,6],[5,6]]; modo = "al"; ini = 1; fim = 6;
  }
  document.addEventListener("lab-ajuda", parar);
  var q = /rede=(\d)/.exec(location.search), rede = q ? +q[1] : null;
  function carregar(i) {
    var r = window.REDES_LAB[i], id = {};
    g = { v: [], a: [], n: 0 };
    Object.keys(r.nos).forEach(function (p) { var c = p.split(",").map(Number); id[r.nos[p]] = ++g.n; g.v.push({ id: g.n, nome: r.nos[p], x: 12 + c[1] * 76 / Math.max(1, r.grade[1] - 1), y: 10 + c[0] * 58 / Math.max(1, r.grade[0] - 1) }); });
    g.a = r.arestas.map(function (e) { return [id[e[0]], id[e[1]]]; });
    ini = fim = sel = null; hist = [];
  }
  if (rede !== null) {
    var s = document.createElement("select"); s.className = "ex-rede"; s.setAttribute("aria-label", "Rede");
    window.REDES_LAB.forEach(function (r, i) { s.add(new Option(r.nome, i)); });
    c.querySelector("h1").replaceWith(s);
    s.addEventListener("change", function () { parar(); rede = +s.value; carregar(rede); desenhar(); });
    carregar(rede);
  }
  desenhar();
})();
