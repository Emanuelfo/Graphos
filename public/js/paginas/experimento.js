/* Experimento dos Cavalos de Guarini: apresentação e seis etapas encadeadas.
   A lógica está em nucleo/experimento.js; tabuleiro e zoom vêm de ui/shell.js. */
(function () {
  const G = window.Graphos, X = G.experimento, raiz = document.getElementById("experimento");
  let p, sel = null, aviso = "", ferramenta = "casas", relogio = null, ciclo = null, confirmar = false, apresentando = false, etapaNaTela = 0;
  document.body.classList.add("lab-tela"); /* mesmo modo de tela própria dos outros experimentos */

  const INSTRUCOES = [
    "Monte o seu tabuleiro: escolha o tamanho, retire casas se quiser e posicione os cavalos. No final, as cores devem trocar de lugar.",
    "Defina como as peças se movem. Depois toque em pelo menos duas casas para conferir para onde a regra leva.",
    "Cada casa é um vértice. Toque em duas casas ligadas pela regra para desenhar a aresta entre elas.",
    "O grafo continua o mesmo quando os vértices mudam de lugar. Reorganize o desenho e observe cruzamentos, ciclos e componentes.",
    "Escolha uma origem e um destino para medir a distância. Compare os graus e procure um ciclo.",
    "Busque a menor sequência de movimentos que troca as cores e acompanhe cada passo no tabuleiro e no grafo."
  ];
  const NOMES_REGRA = { knight: "Cavalo", king: "Rei", rook: "Torre", bishop: "Bispo", queen: "Dama", salto: "Meu salto" };

  const botao = (acao, texto, extra = "") => `<button type="button" class="lab-btn" data-a="${acao}" ${extra}>${texto}</button>`;
  const escolha = (acao, valor, texto, ativo) => botao(acao, texto, `data-v="${valor}" aria-pressed="${ativo}"`);
  const numeros = (id, rotulo, de, ate, atual) => `<label>${rotulo}<select data-c="${id}">${Array.from({ length: ate - de + 1 }, (_, i) => i + de).map((n) => `<option${n === atual ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
  const vertices = (id, rotulo, atual) => `<label>${rotulo}<select data-c="${id}"><option value="">Escolher</option>${G.graph.of(p).V.map((v) => `<option${v === atual ? " selected" : ""}>${v}</option>`).join("")}</select></label>`;
  const dados = (lista) => `<dl class="xp-dados">${lista.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  const quadro = (id, titulo) => `<figure class="card xp-quadro"><figcaption>${titulo}</figcaption><svg id="${id}" role="group" aria-label="${titulo}"></svg><div class="zb"><button type="button" data-zoom="in" aria-label="Aproximar">+</button><button type="button" data-zoom="out" aria-label="Afastar">−</button><button type="button" data-zoom="fit" aria-label="Ajustar à tela">⤢</button></div></figure>`;

  function salvar() { G.project = p; G.save(); }
  function parar() { clearInterval(relogio); relogio = null; }

  /* ---------- Desenho ---------- */
  function grafoSvg(svg, o = {}) {
    const g = G.graph.of(p), P = p.positions, cls = o.cls || (() => ""), pecas = o.pecas || {};
    svg.innerHTML = g.E.map(([a, b]) => `<line class="e${o.aresta ? o.aresta(a, b) : ""}" x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`).join("") +
      g.V.map((v) => `<g class="cell n ${pecas[v] || ""}${cls(v)}" data-id="${v}" tabindex="0" role="button" aria-label="Vértice ${v}${pecas[v] ? (pecas[v] === "W" ? ", cavalo branco" : ", cavalo preto") : ""}"><circle cx="${P[v][0]}" cy="${P[v][1]}" r="23"/><text x="${P[v][0]}" y="${P[v][1] + 6}">${v}</text></g>`).join("") +
      (o.cruzamentos || []).map(([x, y]) => `<circle class="cruz" cx="${x}" cy="${y}" r="6"/>`).join("");
  }
  const noCaminho = (lista) => (a, b) => lista && lista.some((v, i) => i && X.chave(v, lista[i - 1]) === X.chave(a, b)) ? " p" : "";

  function desenhar() {
    const e = p.exp, n = e.atual, g = G.graph.of(p), b = raiz.querySelector("#tab"), gr = raiz.querySelector("#gra");
    const vizinhos = sel && g.adj[sel] ? g.adj[sel] : [];
    if (b) {
      const feitas = g.E.filter(([x, y]) => e.arestas.includes(X.chave(x, y)));
      const k = e.passo, ult = p.solution && k ? p.solution.moves[k - 1] : null;
      G.board.render(b, p, {
        editable: n === 1,
        pieces: n === 6 ? X.posicoes(p, k) : G.pieceMap(p),
        vertices: n === 3,
        edges: n === 3 ? feitas : n === 6 && ult ? [[ult.f, ult.t]] : [],
        edgeCls: () => " p",
        cls: (id) => n === 6 ? (ult && ult.t === id ? " pth" : "") : id === sel ? " sel" : n === 2 && vizinhos.includes(id) ? " nb" : ""
      });
    }
    if (gr) {
      G.geometry.ensure(p, g);
      if (n === 4) grafoSvg(gr, { cruzamentos: G.geometry.crossings(g, p.positions), cls: (v) => " c" + (G.graph.components(g).findIndex((c) => c.includes(v)) % 4) });
      if (n === 5) {
        const caminho = ciclo || (g.adj[p.origin] && g.adj[p.dest] ? G.graph.path(g, p.origin, p.dest) : null);
        grafoSvg(gr, { aresta: noCaminho(ciclo ? [...ciclo, ciclo[0]] : caminho), cls: (v) => (caminho && caminho.includes(v) ? " pth" : "") });
      }
      if (n === 6) {
        const ult = p.solution && e.passo ? p.solution.moves[e.passo - 1] : null;
        grafoSvg(gr, { pecas: X.posicoes(p, e.passo), aresta: noCaminho(ult && [ult.f, ult.t]), cls: (v) => (ult && ult.t === v ? " pth" : "") });
      }
    }
  }

  /* ---------- Painéis de cada etapa ---------- */
  const paineis = {
    1: () => `<div class="xp-linha">${numeros("rows", "Linhas", 2, 8, p.structure.rows)}${numeros("cols", "Colunas", 2, 8, p.structure.cols)}</div>
      <h3>Ao tocar numa casa</h3><div class="xp-linha">${escolha("ferramenta", "casas", "Retirar ou repor", ferramenta === "casas")}${escolha("ferramenta", "W", "Cavalo branco", ferramenta === "W")}${escolha("ferramenta", "B", "Cavalo preto", ferramenta === "B")}</div>
      ${botao("classico", "Usar o problema clássico (3 × 3)")}
      ${dados([["Casas", p.structure.active.length], ["Brancos", p.pieces.W.length], ["Pretos", p.pieces.B.length]])}`,
    2: () => {
      const g = G.graph.of(p), r = p.rule;
      return `<div class="xp-linha">${Object.entries(NOMES_REGRA).map(([v, t]) => escolha("regra", v, t, r.type === v)).join("")}</div>
      ${r.type === "salto" ? `<div class="xp-linha">${numeros("a", "Casas numa direção", 1, 4, r.a)}${numeros("b", "Na perpendicular", 0, 4, r.b)}</div>` : ""}
      <p>${G.rule(p).descricao}</p>
      <p class="xp-leitura">${sel ? `${sel} leva a: <b>${g.adj[sel].join(", ") || "nenhuma casa"}</b>` : "Toque numa casa para testar a regra."}</p>`;
    },
    3: () => {
      const g = G.graph.of(p), f = p.exp.arestas.length;
      return `${dados([["Vértices", g.V.length], ["Arestas desenhadas", `${f} de ${g.E.length}`]])}
      <p class="xp-leitura">${sel ? `${sel} selecionada. Toque na outra ponta da aresta.` : "Toque na primeira casa."}</p>
      ${f >= Math.min(3, g.E.length) && f < g.E.length ? botao("completar", "Completar as arestas restantes") : f < g.E.length ? "<p>Depois de 3 arestas suas, você pode completar o restante automaticamente.</p>" : ""}
      <details><summary>Lista de adjacência do que você desenhou</summary><ul>${g.V.map((v) => `<li><b>${v}</b>: ${g.adj[v].filter((u) => p.exp.arestas.includes(X.chave(u, v))).join(", ") || "sem arestas"}</li>`).join("")}</ul></details>`;
    },
    4: () => {
      const g = G.graph.of(p), a = G.analyze(g), certo = p.exp.palpite === a.comps.length;
      return `<div class="xp-linha">${[["grade", "Grade"], ["circulo", "Círculo"], ["forca", "Forças"]].map(([v, t]) => escolha("layout", v, t, p.layout === v)).join("")}</div>
      <p>Arraste os vértices para tentar desfazer cruzamentos.</p>
      ${dados([["Cruzamentos", `<span id="cruzamentos">${G.geometry.crossings(g, G.geometry.ensure(p, g)).length}</span>`], ["Ciclos independentes", a.cycles], ["Componentes", certo ? a.comps.length : "?"]])}
      <label>Quantas componentes (partes separadas) você vê?<input type="number" min="1" inputmode="numeric" data-c="palpite" value="${p.exp.palpite ?? ""}"></label>
      <p class="xp-leitura">${p.exp.palpite === null ? "" : certo ? "Correto. Reorganizar o desenho não muda esse número." : "Ainda não. Siga as arestas a partir de um vértice e veja quais ele alcança."}</p>`;
    },
    5: () => {
      const g = G.graph.of(p), a = G.analyze(g), c = g.adj[p.origin] && g.adj[p.dest] && p.origin !== p.dest ? G.graph.path(g, p.origin, p.dest) : undefined;
      return `<div class="xp-linha">${vertices("origin", "Origem", p.origin)}${vertices("dest", "Destino", p.dest)}</div>
      <p class="xp-leitura">${c === undefined ? "" : c ? `Distância ${c.length - 1}: ${c.join(" → ")}` : "Não há caminho: estão em componentes diferentes."}</p>
      ${botao("ciclo", ciclo ? "Esconder o ciclo" : "Mostrar um menor ciclo", a.cycles ? "" : "disabled")}
      ${ciclo ? `<p>Ciclo de ${ciclo.length} arestas: ${ciclo.join(" → ")} → ${ciclo[0]}</p>` : a.cycles ? "" : "<p>Este grafo não tem ciclos.</p>"}
      ${dados([["Grau mínimo", a.dmin], ["Grau máximo", a.dmax], [a.conn ? "Maior distância" : "Maior distância numa parte", a.diam]])}
      <details><summary>Grau de cada vértice</summary><ul>${g.V.map((v) => `<li><b>${v}</b>: ${g.adj[v].length}</li>`).join("")}</ul></details>`;
    },
    6: () => {
      const r = p.exp.resultado, m = p.solution ? p.solution.moves : [], k = p.exp.passo;
      if (!r) return botao("resolver", "Buscar a solução");
      if (r.status === "limit") return `<p class="xp-leitura">Esta variação é grande demais para a busca exata no navegador (mais de ${r.states.toLocaleString("pt-BR")} posições). Volte à etapa 1 e use menos casas ou menos cavalos.</p>`;
      if (r.status === "impossible") return `<p class="xp-leitura"><b>Não há solução.</b> Todas as ${r.states.toLocaleString("pt-BR")} posições alcançáveis foram examinadas e nenhuma troca as cores.</p><p>Isso também é um resultado. Volte à etapa 1 ou 2, mude uma coisa e compare.</p>`;
      return `<p class="xp-leitura" role="status">${k === 0 ? `Solução mínima: ${m.length} movimentos.` : `Movimento ${k} de ${m.length}: cavalo ${m[k - 1].c === "W" ? "branco" : "preto"} de ${m[k - 1].f} para ${m[k - 1].t}.`}${k === m.length ? " As cores trocaram de lugar." : ""}</p>
      <input type="range" data-c="passo" min="0" max="${m.length}" value="${k}" aria-label="Movimento da solução">
      <div class="xp-linha">${botao("ir", "Início", 'data-v="0"')}${botao("ir", "Anterior", `data-v="${Math.max(0, k - 1)}"`)}${botao("tocar", relogio ? "Pausar" : "Reproduzir")}${botao("ir", "Próximo", `data-v="${Math.min(m.length, k + 1)}"`)}</div>
      <details><summary>Todos os movimentos</summary><ol>${m.map((x) => `<li>${x.c === "W" ? "Branco" : "Preto"}: ${x.f} → ${x.t}</li>`).join("")}</ol></details>`;
    }
  };

  /* ---------- Telas ---------- */
  const rodape = () => (G.conta && G.conta.estado === "autenticado" ? "Seu progresso é salvo na sua conta." : "Sem conta: o progresso fica salvo somente neste navegador.");

  /* Apresentação e ajuda usam as mesmas janelas (.guia) dos outros experimentos. */
  function dialogo(classe, nome, html) {
    const d = document.createElement("dialog");
    d.className = `guia ${classe}`; d.setAttribute("aria-label", nome); d.innerHTML = html;
    document.body.appendChild(d);
    return d;
  }
  const abrirJanela = (d) => (d.showModal ? d.showModal() : d.setAttribute("open", ""));
  const fecharJanela = (d) => (d.close ? d.close() : d.removeAttribute("open"));
  const intro = dialogo("guia-intro", "Cavalos de Guarini", `<a class="ex-voltar" href="laboratorio.html" aria-label="Voltar ao Laboratório">←</a>
    <div class="guia-figura" aria-hidden="true">♘ ⇄ ♞</div><h2>Cavalos de Guarini</h2>
    <p>Cavalos brancos e pretos querem trocar de lugar. Será que dá? Monte a sua versão do problema e investigue usando um grafo.</p>
    <section><h3>Objetivo</h3><p>Descobrir se a troca é possível e, se for, qual é a menor sequência de movimentos.</p></section>
    <p>São 6 etapas, do tabuleiro à solução.</p>
    <button type="button" class="lab-btn guia-ok" data-a="abrir" autofocus></button>`);
  const comecar = intro.querySelector(".guia-ok");
  comecar.addEventListener("click", () => { p.exp.iniciado = true; salvar(); fecharJanela(intro); mostrar(); });

  function apresentacao() {
    comecar.textContent = p.exp.iniciado ? `Continuar na etapa ${p.exp.atual}` : "Começar experimento";
    abrirJanela(intro);
  }

  const ajuda = dialogo("guia-ajuda", "Ajuda", `<h2></h2><p></p><ul>
    <li>Toque nos números no topo para rever uma etapa já liberada.</li>
    <li>Nos quadros, use + e − para o zoom e ⤢ para ajustar à tela.</li>
    <li>A seta no canto volta ao Laboratório. O progresso fica salvo.</li></ul>
    <button type="button" class="lab-btn guia-ok">Voltar ao experimento</button>`);
  ajuda.querySelector(".guia-ok").addEventListener("click", () => fecharJanela(ajuda));

  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && apresentando) { apresentando = false; mostrar(); }
  });

  function mostrar() {
    const e = p.exp;
    const n = e.atual, falta = X.pendencia(p, n);
    const svgs = n <= 3 ? quadro("tab", "Tabuleiro") : n === 6 ? quadro("tab", "Tabuleiro") + quadro("gra", "Grafo") : quadro("gra", "Grafo");
    const rolagem = etapaNaTela === n ? [".xp-corpo", ".xp-painel"].map((q) => raiz.querySelector(q)?.scrollTop || 0) : [0, 0];
    etapaNaTela = n;
    const foco = document.activeElement && raiz.contains(document.activeElement) ? document.activeElement.dataset : null;
    raiz.classList.toggle("cheia", apresentando);
    raiz.innerHTML = `<div class="xp"><header class="ex-topo"><a class="ex-voltar" href="laboratorio.html" aria-label="Voltar ao Laboratório">←</a><span class="xp-nome">Cavalos de Guarini<small class="xp-passo">Etapa ${n} de 6</small></span>${botao("tela", apresentando ? "Sair da apresentação" : "Apresentar")}${botao("ajuda", "?", 'aria-label="Ajuda"')}</header>
    <nav aria-label="Etapas"><ol class="xp-trilha">${X.ETAPAS.map((t, i) => `<li class="${i + 1 < e.liberada ? "feita" : ""}"><button type="button" data-a="etapa" data-v="${i + 1}" aria-label="Etapa ${i + 1}: ${t}${i + 1 > e.liberada ? " (bloqueada)" : ""}" ${i + 1 === n ? 'aria-current="step"' : ""} ${i + 1 > e.liberada ? "disabled" : ""}><i>${i + 1}</i><span>${t}</span></button></li>`).join("")}</ol></nav>
    <div class="xp-corpo"><h1>${n}. ${X.ETAPAS[n - 1]}</h1><p class="xp-instrucao">${INSTRUCOES[n - 1]}</p>
    ${n < e.liberada && n < 3 ? '<p class="xp-nota">Etapa já concluída. Se você mudar algo aqui, as etapas seguintes precisarão ser confirmadas de novo.</p>' : ""}
    <div class="xp-area xp-e${n}"><div class="xp-quadros">${svgs}</div><section class="xp-painel" aria-label="Ferramentas">${paineis[n]()}</section></div></div>
    <p class="xp-aviso" role="status">${aviso}</p>
    <footer class="xp-rodape">${n > 1 ? botao("etapa", "Voltar", `data-v="${n - 1}"`) : "<span></span>"}
    <p>${falta || (n < 6 ? "Etapa pronta." : "Experimento concluído. Você pode rever as etapas ou criar outra variação.")}</p>
    ${n < 6 ? botao("concluir", `Ir para ${X.ETAPAS[n]}`, falta ? "disabled" : "") : "<span></span>"}</footer>
    <p class="xp-nota">${rodape()} ${confirmar ? `Apagar esta variação? ${botao("apagar", "Apagar")} ${botao("manter", "Manter")}` : `<button type="button" class="xp-link" data-a="recomecar">Recomeçar do zero</button>`}</p></div>`;
    [".xp-corpo", ".xp-painel"].forEach((q, i) => { raiz.querySelector(q).scrollTop = rolagem[i]; });
    desenhar();
    ligarViewports();
    if (foco && foco.a) { const el = raiz.querySelector(`[data-a="${foco.a}"]${foco.v ? `[data-v="${foco.v}"]` : ""}`); if (el) el.focus({ preventScroll: true }); }
    else if (foco && foco.c) { const el = raiz.querySelector(`[data-c="${foco.c}"]`); if (el) el.focus({ preventScroll: true }); }
  }

  /* ---------- Interação ---------- */
  function ligarViewports() {
    const tab = raiz.querySelector("#tab"), gra = raiz.querySelector("#gra");
    if (tab) G.viewport(tab, { fit: () => G.board.fit(p.structure), tap: tocarCasa });
    if (gra) {
      const arrasta = p.exp.atual === 4;
      const vp = G.viewport(gra, {
        fit: () => G.geometry.fit(p.positions), tap: () => { },
        drag: arrasta ? (id, x, y) => { p.positions[id] = [x, y]; p.layout = "manual"; desenhar(); } : null,
        dragEnd: () => { p.exp.arranjou = true; salvar(); mostrar(); }
      });
      vp.fit();
    }
  }

  function tocarCasa(id) {
    const e = p.exp, n = e.atual, ativa = p.structure.active.includes(id);
    aviso = "";
    if (n === 1) {
      if (ferramenta === "casas") {
        p.structure.active = G.allCells(p.structure.rows, p.structure.cols).filter((c) => (c === id ? !ativa : p.structure.active.includes(c)));
        for (const c of ["W", "B"]) p.pieces[c] = p.pieces[c].filter((x) => x !== id);
        X.alterar(p, "estrutura");
      } else {
        if (!ativa) aviso = "Reponha a casa antes de colocar um cavalo nela.";
        else {
          const tinha = p.pieces[ferramenta].includes(id);
          if (!tinha && p.pieces[ferramenta].length >= X.MAX_PECAS) aviso = `O limite é de ${X.MAX_PECAS} cavalos de cada cor.`;
          else {
            for (const c of ["W", "B"]) p.pieces[c] = p.pieces[c].filter((x) => x !== id);
            if (!tinha) p.pieces[ferramenta].push(id);
            X.alterar(p, "pecas");
          }
        }
      }
    } else if (!ativa) return;
    else if (n === 2) {
      sel = id;
      if (!e.testadas.includes(id)) e.testadas.push(id);
    } else if (n === 3) {
      if (!sel || sel === id) sel = sel ? null : id;
      else {
        const k = X.chave(sel, id);
        if (!G.graph.of(p).adj[sel].includes(id)) aviso = `A regra não liga ${sel} a ${id}. Tente outra casa.`;
        else if (e.arestas.includes(k)) aviso = "Essa aresta já foi desenhada.";
        else { e.arestas.push(k); aviso = `Aresta ${sel} a ${id} criada.`; }
        sel = null;
      }
    } else return;
    salvar(); mostrar();
  }

  function irPara(k) { p.exp.passo = k; salvar(); mostrar(); }

  const acoes = {
    ajuda: () => {
      parar();
      ajuda.querySelector("h2").textContent = X.ETAPAS[p.exp.atual - 1];
      ajuda.querySelector("p").textContent = INSTRUCOES[p.exp.atual - 1];
      abrirJanela(ajuda);
    },
    tela: () => {
      apresentando = !apresentando;
      if (apresentando) raiz.requestFullscreen?.().catch(() => { });
      else if (document.fullscreenElement) document.exitFullscreen();
    },
    etapa: (v) => { if (+v <= p.exp.liberada) { p.exp.atual = +v; sel = null; ciclo = null; parar(); } },
    concluir: () => { if (X.concluir(p)) { sel = null; ciclo = null; } },
    ferramenta: (v) => { ferramenta = v; },
    classico: () => { p.structure = { rows: 3, cols: 3, active: G.allCells(3, 3) }; p.pieces = { W: ["A1", "A3"], B: ["C1", "C3"] }; X.alterar(p, "estrutura"); },
    regra: (v) => { p.rule = v === "salto" ? { type: v, a: 3, b: 1 } : { type: v }; sel = null; X.alterar(p, "regra"); },
    completar: () => { p.exp.arestas = G.graph.of(p).E.map(([a, b]) => X.chave(a, b)); sel = null; },
    layout: (v) => { G.geometry.apply(p, G.graph.of(p), v); p.exp.arranjou = true; },
    ciclo: () => { ciclo = ciclo ? null : X.menorCiclo(G.graph.of(p)); },
    ir: (v) => { parar(); p.exp.passo = +v; },
    tocar: () => {
      if (relogio) return parar();
      const total = p.solution.moves.length;
      if (p.exp.passo >= total) p.exp.passo = 0;
      relogio = setInterval(() => { const k = p.exp.passo + 1; if (k >= total) parar(); irPara(Math.min(k, total)); }, 900);
    },
    recomecar: () => { confirmar = true; },
    manter: () => { confirmar = false; },
    apagar: () => { parar(); p = X.novo(); confirmar = false; sel = null; ciclo = null; etapaNaTela = 0; apresentacao(); }
  };

  raiz.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-a]");
    if (!b || b.disabled) return;
    aviso = "";
    if (b.dataset.a === "resolver") {
      b.disabled = true; b.textContent = "Buscando…";
      return void setTimeout(() => { X.resolver(p); salvar(); mostrar(); }, 30);
    }
    acoes[b.dataset.a](b.dataset.v);
    salvar(); mostrar();
  });

  raiz.addEventListener("change", (ev) => {
    const c = ev.target.dataset.c, v = ev.target.value;
    if (!c) return;
    aviso = "";
    if (c === "rows" || c === "cols") {
      p.structure[c] = +v;
      p.structure.active = G.allCells(p.structure.rows, p.structure.cols);
      p.pieces = { W: [], B: [] };
      X.alterar(p, "estrutura");
    } else if (c === "a" || c === "b") { p.rule[c] = +v; sel = null; X.alterar(p, "regra"); }
    else if (c === "palpite") p.exp.palpite = v === "" ? null : +v;
    else if (c === "origin" || c === "dest") { p[c] = v || null; ciclo = null; }
    else if (c === "passo") { parar(); p.exp.passo = +v; }
    salvar(); mostrar();
  });

  /* Só lê o projeto depois que a sessão (e o estado da conta) estiver resolvida. */
  function iniciar() {
    let salvo = null;
    try { salvo = JSON.parse(localStorage.getItem("graphos.projeto")); } catch (e) { /* sem armazenamento ou dado ilegível */ }
    p = G.project = X.preparar(salvo);
    mostrar();
    apresentacao();
  }
  if (G.conta && G.conta.pronto) G.conta.pronto.then((estado) => { if (estado !== "nao-autenticado") iniciar(); });
  else iniciar();
})();
