/* Sandbox do cavalo: tabuleiro, peças e casas livres; as etapas são opcionais. */
(function () {
  document.body.classList.add("lab-tela");
  var c = document.getElementById("conteudo");
  var hip = /hip=1/.test(location.search), revelado = !hip, resposta = "";
  var botoes = function (l) { return l.map(function (b) { return '<button class="lab-btn" data-b="' + b[0] + '">' + b[1] + "</button>"; }).join(""); };
  c.innerHTML = '<div class="ex"><header class="ex-topo"><a class="ex-voltar" href="laboratorio.html" aria-label="Voltar ao Laboratório">←</a><h1>Tabuleiro de peças</h1><button class="lab-btn" data-b="tela">Apresentar</button></header><div class="ex-barra"><div class="ex-grupo tres" role="group" aria-label="Interação"><button class="lab-btn" data-b="mover">Mover</button><button class="lab-btn" data-b="peca">Peças</button><button class="lab-btn" data-b="casa">Casas</button></div><div class="ex-grupo tres" role="group" aria-label="Ver como"><button class="lab-btn" data-b="v0">Casas</button><button class="lab-btn" data-b="v1">Ligações</button><button class="lab-btn" data-b="v2">Grafo</button></div><div class="ex-grupo tres" role="group" aria-label="Peça e tamanho"><label>Peça <select data-s="t"><option value="c">Cavalo</option><option value="t">Torre</option><option value="b">Bispo</option><option value="d">Rainha</option><option value="r">Rei</option></select></label><label>Linhas <select data-s="l"></select></label><label>Colunas <select data-s="c"></select></label></div><div class="ex-grupo tres" role="group" aria-label="Ações"><button class="lab-btn" data-b="desfazer">Desfazer</button><button class="lab-btn" data-b="limpar">Reiniciar</button><button class="lab-btn" data-b="guia">Demonstrar</button></div></div>' +
    (hip ? '<div class="ex-hip"><select data-h aria-label="O que prever"><option value="2">Ligações</option><option value="3">Componentes</option></select><input data-p type="number" min="0" placeholder="Seu palpite" aria-label="Seu palpite"><button class="lab-btn" data-b="conf">Conferir</button></div>' : "") +
    '<svg class="ex-quadro" viewBox="0 0 100 100" aria-label="Tabuleiro"></svg>' +
    '<div class="ex-pe"><p class="ex-dica" aria-live="polite"></p><div class="ex-guia" hidden>' + botoes([["ant","Anterior"],["prox","Próxima"],["sair","Explorar livre"]]) + '</div><dl class="ex-dados"></dl></div></div>';
  var $ = function (s) { return c.querySelector(s); }, svg = $("svg"), L = 3, C = 3, P = "c", modo = "mover", vista = 0, etapa = -1, sel = null, hist = [], s;
  var dicas = { mover: "Toque em uma peça e depois em uma casa marcada.", peca: "Toque em uma casa: vazia, branco, preto.", casa: "Toque em uma casa para retirá-la ou devolvê-la." };
  var etapas = [["O problema: os cavalos brancos e pretos conseguem trocar de lugar?", 0], ["Toque em uma peça: os números mostram quantos saltos levam a cada casa.", 0], ["Tente trocar as cores movendo uma peça por vez.", 1], ["Agora veja o grafo. A ordem dos cavalos no ciclo pode mudar?", 2]];
  c.querySelectorAll('[data-s="l"], [data-s="c"]').forEach(function (x) { for (var n = 3; n <= 6; n++) x.add(new Option(n, n)); });
  function zerar() { s = { p: {}, fora: [], n: 0 }; s.p[0] = s.p[C - 1] = "p"; s.p[(L - 1) * C] = s.p[L * C - 1] = "b"; sel = null; }
  function viz(i) {
    var reta = [[1,0],[-1,0],[0,1],[0,-1]], diag = [[1,1],[1,-1],[-1,1],[-1,-1]], todas = reta.concat(diag), res = [];
    ({ c: [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]], t: reta, b: diag, d: todas, r: todas })[P].forEach(function (d) {
      for (var n = 1; ; n++) {
        var l = Math.floor(i / C) + d[0] * n, k = i % C + d[1] * n, j = l * C + k;
        if (l < 0 || l >= L || k < 0 || k >= C || s.fora.indexOf(j) >= 0) break;
        res.push(j); if (P === "c" || P === "r") break;
      }
    });
    return res;
  }
  function dist(i) { var d = {}, f = [i]; d[i] = 0; while (f.length) { var u = f.shift(); viz(u).forEach(function (v) { if (d[v] === undefined) { d[v] = d[u] + 1; f.push(v); } }); } return d; }
  function desenhar() {
    var casas = [], ordem = [], vis = {}, arestas = [], t = 92 / Math.max(L, C), pos = {}, d = sel === null ? {} : dist(sel), comp = 0;
    for (var i = 0; i < L * C; i++) if (s.fora.indexOf(i) < 0) casas.push(i);
    function dfs(u) { vis[u] = 1; ordem.push(u); viz(u).forEach(function (v) { if (!vis[v]) dfs(v); }); }
    casas.forEach(function (u) { if (!vis[u]) { comp++; dfs(u); } viz(u).forEach(function (v) { if (u < v) arestas.push([u, v]); }); });
    for (var j = 0; j < L * C; j++) pos[j] = [50 + (j % C - (C - 1) / 2) * t, 50 + (Math.floor(j / C) - (L - 1) / 2) * t];
    if (vista === 2) ordem.forEach(function (u, n) { var a = 2 * Math.PI * n / ordem.length; pos[u] = [50 + 42 * Math.sin(a), 50 - 42 * Math.cos(a)]; });
    var r = vista === 2 ? Math.min(7, 110 / casas.length) : t / 2 - .6, h = "";
    var liga = vista ? arestas.map(function (e) { var u = pos[e[0]], v = pos[e[1]]; return '<line x1="' + u[0] + '" y1="' + u[1] + '" x2="' + v[0] + '" y2="' + v[1] + '"/>'; }).join("") : "";
    for (var k = 0; k < L * C; k++) {
      var fora = s.fora.indexOf(k) >= 0; if (vista === 2 && fora) continue;
      var x = pos[k][0], y = pos[k][1], alvo = sel !== null && viz(sel).indexOf(k) >= 0 && !s.p[k];
      var cls = "casa" + ((Math.floor(k / C) + k % C) % 2 ? " escura" : "") + (fora ? " fora" : "") + (alvo ? " alvo" : "") + (sel === k ? " sel" : "");
      h += '<g data-k="' + k + '" tabindex="0" role="button" aria-label="Casa ' + String.fromCharCode(65 + k % C) + (L - Math.floor(k / C)) + (s.p[k] ? ", cavalo " + (s.p[k] === "b" ? "branco" : "preto") : "") + '">' +
        (vista === 2 ? '<circle class="' + cls + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>' : '<rect class="' + cls + '" x="' + (x - r) + '" y="' + (y - r) + '" width="' + 2 * r + '" height="' + 2 * r + '" rx="3"/>') +
        (s.p[k] ? '<text class="peca ' + s.p[k] + '" x="' + x + '" y="' + (y + r * .45) + '" style="font-size:' + r * 1.4 + 'px">' + ({ c: "♞", t: "♜", b: "♝", d: "♛", r: "♚" })[P] + '</text>' : d[k] ? '<text x="' + x + '" y="' + (y + 2) + '">' + d[k] + "</text>" : "") + "</g>";
    }
    svg.innerHTML = vista === 2 ? liga + h : h + liga;
    $(".ex-dados").innerHTML = [["Saltos feitos", s.n], ["Casas", casas.length], ["Ligações", arestas.length], ["Componentes", comp]].map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + (!revelado && x[0] !== "Saltos feitos" && x[0] !== "Casas" ? "?" : x[1]) + "</dd></div>"; }).join("");
    $(".ex-dica").textContent = resposta ? resposta : hip && !revelado && etapa < 0 ? "Monte um tabuleiro, escreva o palpite e confira." : etapa < 0 ? dicas[modo] : (etapa + 1) + " de 4. " + etapas[etapa][0];
    $(".ex-guia").hidden = etapa < 0;
    [0, 1, 2].forEach(function (n) { $('[data-b="v' + n + '"]').setAttribute("aria-pressed", n === vista); });
    Object.keys(dicas).forEach(function (m) { $('[data-b="' + m + '"]').setAttribute("aria-pressed", m === modo); });
    $('[data-s="l"]').value = L; $('[data-s="c"]').value = C;
  }
  function tocar(k) {
    if (hip && modo !== "mover") { revelado = false; resposta = ""; }
    var antes = JSON.stringify(s), fora = s.fora.indexOf(k);
    if (modo === "casa") { if (fora >= 0) s.fora.splice(fora, 1); else { s.fora.push(k); delete s.p[k]; } sel = null; }
    else if (fora >= 0) return;
    else if (modo === "peca") { if (!s.p[k]) s.p[k] = "b"; else if (s.p[k] === "b") s.p[k] = "p"; else delete s.p[k]; sel = null; }
    else if (s.p[k]) sel = sel === k ? null : k;
    else if (sel !== null && viz(sel).indexOf(k) >= 0) { s.p[k] = s.p[sel]; delete s.p[sel]; s.n++; sel = null; }
    if (JSON.stringify(s) !== antes) hist.push(antes);
    desenhar();
  }
  svg.addEventListener("click", function (e) { var g = e.target.closest("[data-k]"); if (g) tocar(+g.dataset.k); });
  svg.addEventListener("keydown", function (e) { var g = e.target.closest("[data-k]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tocar(+g.dataset.k); svg.querySelector('[data-k="' + g.dataset.k + '"]').focus(); } });
  c.addEventListener("change", function (e) { var q = e.target.dataset.s; if (!q) return; if (hip) { revelado = false; resposta = ""; } if (q === "t") { P = e.target.value; sel = null; return desenhar(); } if (q === "l") L = +e.target.value; else C = +e.target.value; hist = []; etapa = -1; zerar(); desenhar(); });
  c.addEventListener("click", function (e) {
    var b = e.target.dataset.b; if (!b) return;
    if (b === "conf") { var v = $("[data-p]").value; if (v === "") return; revelado = true; desenhar(); var n = +c.querySelectorAll(".ex-dados dd")[+$("[data-h]").value].textContent; resposta = +v === n ? "Acertou: o cálculo também deu " + n + "." : "Seu palpite foi " + v + "; o cálculo deu " + n + "."; return desenhar(); }
    if (hip && b !== "tela" && b !== "desfazer" && !/^v\d$/.test(b)) { revelado = false; resposta = ""; }
    if (dicas[b]) { modo = b; sel = null; }
    else if (/^v\d$/.test(b)) vista = +b[1];
    else if (b === "desfazer") { if (hist.length) s = JSON.parse(hist.pop()); sel = null; }
    else if (b === "limpar") { hist.push(JSON.stringify(s)); zerar(); }
    else if (b === "guia") { L = C = 3; P = "c"; $('[data-s="t"]').value = P; hist = []; zerar(); etapa = 0; modo = "mover"; vista = 0; }
    else if (b === "ant" || b === "prox") { etapa = Math.max(0, Math.min(3, etapa + (b === "prox" ? 1 : -1))); vista = etapas[etapa][1]; }
    else if (b === "sair") etapa = -1;
    else if (b === "tela") { var ex = $(".ex"), on = ex.classList.toggle("cheia"); e.target.textContent = on ? "Sair da tela cheia" : "Apresentar"; if (on && ex.requestFullscreen) ex.requestFullscreen().catch(function () {}); else if (!on && document.fullscreenElement) document.exitFullscreen(); }
    desenhar();
  });
  document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement) { $(".ex").classList.remove("cheia"); $('[data-b="tela"]').textContent = "Apresentar"; } });
  zerar(); desenhar();
})();
