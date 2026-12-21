/* Graphos / licao: player das aulas interativas (tela cheia). Etapas em js/dados/licoes.js:
     explica  conteúdo didático (não vale nota)
     escolha, numero, marcar, ligar, jogar, julgar, montar   questões: uma verificação cada
     texto    reflexão com raciocínio de referência (não vale nota; nada é digitado)
   Progresso = etapas percorridas. Aproveitamento = acertos / questões. A evidência "lic:<fase>" só é enviada
   à jornada com aproveitamento >= 70%; XP e GCoins continuam decididos por jornada.js e economia.js.
   Um novo formato é uma função R.<tipo>(c) que desenha em #area e chama pergunta(verificar). */
(function (G) {
  if (document.body.dataset.page !== "licao") return;
  const N = G.guarini, D = G.licoes || {}, Jor = G.jornada, $ = G.$;
  const param = new URLSearchParams(location.search).get("fase");
  const own = (p) => p && p.page === "licao";
  const phase = own(Jor.phase(param)) ? Jor.phase(param) : Jor.pagePhases("licao").find((p) => Jor.status(p.id) === "available") || Jor.pagePhases("licao")[0];
  const root = $("#conteudo"), def = D[phase.id];
  const aviso = (titulo, html) => (root.innerHTML = `<section class="pl-end"><h1>${titulo}</h1>${html}<a class="pl-btn" href="${G.href("index.html")}">Voltar ao mapa</a></section>`);
  if (!Jor.isFree() && Jor.status(phase.id) === "locked") {
    document.body.classList.add("pl-ended");
    return aviso("Fase bloqueada", `<p>Antes de ${phase.id} · ${phase.nome}, conclua: ${Jor.missing(phase.id).map((m) => `<a href="${m.href}">${m.id} · ${m.nome}</a>`).join(", ")}.</p>`);
  }
  if (!def) return aviso("Atividade em preparação", "<p>Esta fase ainda não tem atividade.</p>");
  /* Toda aula começa ensinando: sem explicação própria, usa o contexto e o conceito cadastrados na fase. */
  const E = def.etapas[0].t === "explica" ? def.etapas : [{ t: "explica", titulo: phase.nome, blocos: [phase.contexto, phase.conceito] }, ...def.etapas];
  const ok = [], score = [], mem = {}, paths = {};
  let i = 0, check = null, answered = false;
  const main = root.innerHTML;
  let svg, area, fb, task, cta, fig;
  const say = (k, h) => { fb.className = "fb " + k; fb.innerHTML = h; };
  const fmt = (n) => Number(n).toLocaleString("pt-BR");
  const T = (x, c) => (typeof x === "function" ? x(c) : x);
  const C = 50;
  const cellRC = (id) => N.parse(id);

  /* ---------- Contexto de uma etapa ---------- */
  function mk(e) {
    const c = { e, cfg: T(e.cfg, { mem }) || null, mem, fmt, N };
    if (c.cfg) {
      c.g = N.build(c.cfg);
      let s;
      Object.defineProperty(c, "sol", { enumerable: true, get() { return s || (s = N.solve(c.cfg, { graph: c.g })); } });
    }
    return c;
  }

  /* ---------- Desenho (tabuleiro retangular ou grafo livre) ---------- */
  const xy = (c, id) => {
    if (c.g.pos) return c.g.pos[id];
    const { r, c: k } = cellRC(id);
    return { x: k * C + C / 2, y: r * C + C / 2 };
  };
  function draw(c, o = {}) {
    const cfg = c.cfg, pieces = o.pieces || {}, cls = o.cls || {}, cut = o.cut || new Set();
    let h = "", vb;
    const edges = o.edges || (cfg.graph || o.grafo ? c.g.E : []);
    const eh = (list) =>
      list.map(([a, b]) => {
        const p = xy(c, a), q = xy(c, b), k = [a, b].sort().join("|");
        return `<line class="lg-e${cut.has(k) ? " cut" : ""}${o.edgeCls ? o.edgeCls(a, b) : ""}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>` +
          (o.edgeTap ? `<line class="lg-hit" data-edge="${k}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>` : "");
      }).join("");
    if (cfg.graph) {
      const xs = cfg.graph.nodes.map((n) => n.x), ys = cfg.graph.nodes.map((n) => n.y);
      const x0 = Math.min(...xs) - 34, y0 = Math.min(...ys) - 34;
      vb = [x0, y0, Math.max(...xs) + 34 - x0, Math.max(...ys) + 34 - y0];
      h += eh(edges);
      cfg.graph.nodes.forEach((n) => {
        h += `<g class="lg-n ${cls[n.id] || ""}" data-id="${n.id}" tabindex="0" role="button" aria-label="Vértice ${n.label || n.id}"><circle cx="${n.x}" cy="${n.y}" r="17"/><text x="${n.x}" y="${n.y + 4}" text-anchor="middle">${n.label || ""}</text></g>`;
        if (pieces[n.id]) h += G.knight(n.x - 15, n.y - 16, 30, pieces[n.id]).replace("<use ", '<use pointer-events="none" ');
      });
    } else {
      const gone = new Set(cfg.removed || []);
      vb = [-4, -4, cfg.cols * C + 8, cfg.rows * C + 8];
      for (let r = 0; r < cfg.rows; r++)
        for (let k = 0; k < cfg.cols; k++) {
          const id = N.cid(r, k), on = !gone.has(id);
          h += `<g class="cell${on ? " " + (cls[id] || "") : ""}" data-id="${id}" tabindex="0" role="button" aria-label="Casa ${id}${on ? "" : " removida"}"><rect x="${k * C}" y="${r * C}" width="${C}" height="${C}" class="${on ? ((r + k) % 2 ? "dk" : "lt") : "void"}"/>${on ? `<text class="id" x="${k * C + 4}" y="${r * C + 11}">${id}</text>` : ""}</g>`;
        }
      h += eh(edges);
      if (o.dots) c.g.V.forEach((v) => { const p = xy(c, v); h += `<circle class="vx" cx="${p.x}" cy="${p.y}" r="4.5" pointer-events="none"/>`; });
      Object.entries(pieces).forEach(([id, col]) => {
        const { r, c: k } = cellRC(id);
        h += G.knight(k * C + C * 0.1, r * C + C * 0.06, C * 0.8, col).replace("<use ", '<use pointer-events="none" ');
      });
    }
    (o.marks || []).forEach(({ id, kind }) => {
      const p = xy(c, id);
      h += `<circle class="goal ${kind}" cx="${p.x + (cfg.graph ? 0 : 15)}" cy="${p.y + (cfg.graph ? 22 : 15)}" r="5" pointer-events="none"/>`;
    });
    svg.setAttribute("viewBox", vb.map((n) => +n.toFixed(1)).join(" "));
    svg.setAttribute("aria-label", cfg.graph ? "Grafo" : `Tabuleiro ${cfg.rows} por ${cfg.cols}`);
    svg.innerHTML = h;
  }
  const pmap = (st) => { const m = {}; st.W.forEach((v) => (m[v] = "W")); st.B.forEach((v) => (m[v] = "B")); return m; };
  const tapOf = (ev) => { const g = ev.target.closest("[data-id]"); return g ? g.dataset.id : null; };
  let onTap = null, onEdge = null;

  /* ---------- Resposta ---------- */
  const total = () => score.filter((x) => x !== undefined).length;
  const hits = () => score.filter(Boolean).length;
  const pct = () => (total() ? Math.round((hits() / total()) * 100) : 100);
  const passed = () => hits() * 10 >= total() * 7;
  const button = (label, on) => { cta.textContent = label; cta.disabled = !on; };
  const ready = (on) => !answered && (cta.disabled = !on);
  /* verificar() devolve true/false (acerto), ou null quando ainda não há uma resposta válida. */
  const pergunta = (verificar) => { check = verificar; button("Verificar", false); };
  const atividade = (label = "Continuar", on = true) => { check = null; button(label, on); };
  function bar() {
    const n = ok.filter(Boolean).length, v = Math.round((n / E.length) * 100);
    $("#lic-prog").setAttribute("aria-valuenow", v);
    $("#lic-prog i").style.width = v + "%";
    $("#lic-count").textContent = `${n}/${E.length}`;
  }
  function settle(right, extra) {
    answered = true; ok[i] = true; bar();
    if (right !== undefined) score[i] = right;
    area.classList.add("done");
    const placar = total() ? `<span>Aproveitamento: ${pct()}% (${hits()} de ${total()})</span>` : "";
    if (right === false) say("bad", `<b>Não foi dessa vez.</b> ${extra || "Siga em frente, você poderá tentar de novo."} ${placar}`);
    else if (right) say("ok", `<b>Muito bem, resposta correta!</b> ${extra || ""} ${placar}`);
    button("Continuar", true);
  }
  function next() {
    if (i < E.length - 1) { i++; show(); } else finish();
  }
  function act() {
    if (cta.disabled) return;
    if (answered) return next();
    const e = E[i];
    if (!check) { ok[i] = true; bar(); return next(); }
    const r = check();
    if (r === null) return;
    if (r === "reflexao") return;
    const c = r.c || mk(e);
    settle(r.right, r.right ? T(e.expl, c) : r.msg);
  }

  /* ---------- Resultado ---------- */
  function finish() {
    const win = passed(), first = !Jor.isDone(phase.id), coins = () => (G.carteira ? G.carteira.saldo() : 0);
    const before = coins(), xp = Jor.xp();
    if (win && !Jor.isFree()) Jor.evidence("lic:" + phase.id);
    const gc = coins() - before, pts = Jor.xp() - xp;
    const nx = win && PHASE_AFTER();
    document.body.classList.add("pl-ended");
    root.innerHTML = `<section class="pl-end ${win ? "win" : "lose"}" role="status">
      <div class="pl-medal" aria-hidden="true">${win ? "★" : "↻"}</div>
      <h1>${win ? "Fase concluída!" : "Ainda não foi desta vez"}</h1>
      <p>${phase.id} · ${phase.nome}</p>
      <strong class="pl-pct">${pct()}%</strong>
      <dl><div><dt>Acertos</dt><dd id="r-ok">${hits()}</dd></div><div><dt>Erros</dt><dd id="r-bad">${total() - hits()}</dd></div><div><dt>Etapas</dt><dd>${E.length}</dd></div></dl>
      <p>${!win ? "Para concluir são necessários 70% de acertos. Tente de novo quando quiser." : Jor.isFree() ? "Modo livre: sem recompensas." : first ? `Recompensas: +${pts} XP${gc ? ` e +${gc} GCoins` : ""}` : "Revisão registrada. A recompensa já tinha sido recebida."}</p>
      ${win ? (nx ? `<a class="pl-btn" id="lic-go" href="${nx.href}">Continuar para a próxima fase</a>` : "") : '<button type="button" class="pl-btn" id="lic-retry">Refazer a fase</button>'}
      <a class="pl-btn ghost" href="${G.href("index.html")}">Voltar ao mapa</a></section>`;
    const again = $("#lic-retry");
    if (again) again.onclick = () => { i = 0; ok.length = score.length = 0; Object.keys(mem).forEach((k) => delete mem[k]); Object.keys(paths).forEach((k) => delete paths[k]); mount(); };
  }
  const PHASE_AFTER = () => {
    const n = Jor.PHASES[Jor.PHASES.findIndex((p) => p.id === phase.id) + 1];
    return n && (Jor.isFree() || Jor.status(n.id) !== "locked") ? n : null;
  };

  /* ---------- Formatos ---------- */
  const R = {};
  const shuffle = (a) => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const pressed = (sel, on) => area.querySelectorAll(sel).forEach((b) => { const y = on(b); b.classList.toggle("on", y); b.setAttribute("aria-pressed", String(y)); });
  const cutSet = (cfg) => new Set((cfg.cut || []).map((x) => x.slice().sort().join("|")));
  const figure = (c, pieces = true) => c.cfg && draw(c, { pieces: pieces && c.cfg.W ? pmap(c.cfg) : {}, cut: cutSet(c.cfg), grafo: c.e.grafo, dots: c.e.dots });

  R.explica = (c) => {
    const e = c.e, hot = new Set((e.arestas || []).map((a) => a.slice().sort().join("|")));
    if (c.cfg) draw(c, { cls: Object.fromEntries((e.vertices || []).map((v) => [v, "sel"])), edgeCls: (a, b) => (hot.has([a, b].sort().join("|")) ? " hot" : "") });
    area.innerHTML = e.blocos.map((b) => `<p>${b}</p>`).join("");
    atividade();
  };

  function choices(list, order, right) {
    let pick = null;
    area.innerHTML = `<div class="lic-opts" role="group" aria-label="Alternativas">${order.map((k) => `<button type="button" class="choice" data-k="${k}" aria-pressed="false">${list[k]}</button>`).join("")}</div>`;
    area.onclick = (ev) => {
      const b = ev.target.closest("[data-k]");
      if (!b || answered) return;
      pick = +b.dataset.k;
      pressed(".choice", (x) => x === b);
      if (right === null) mem.escolha = list[pick];
      ready(true);
    };
    if (right === null) atividade("Continuar", false);
    else pergunta(() => ({ right: pick === right }));
  }
  R.escolha = (c) => {
    const list = T(c.e.opcoes, c), right = T(c.e.certa, c);
    if (c.e.visual) visual(c); else figure(c, !c.e.semPecas);
    choices(list, shuffle(list.map((_, k) => k)), right === "qualquer" ? null : right);
  };
  R.numero = (c) => {
    if (c.e.visual) visual(c); else figure(c);
    const v = T(c.e.valor, c), set = new Set([v]);
    shuffle([v - 2, v - 1, v + 1, v + 2, v + 3, v * 2].filter((n) => n >= 0 && n !== v)).forEach((n) => set.size < 4 && set.add(n));
    const list = [...set].sort((a, b) => a - b);
    choices(list, list.map((_, k) => k), list.indexOf(v));
    area.firstElementChild.classList.add("num");
  };

  R.texto = (c) => {
    figure(c);
    area.innerHTML = '<p class="mut">Pense na sua resposta e depois compare. Esta etapa não vale nota.</p>';
    atividade("Ver raciocínio");
    check = () => { area.innerHTML = `<p class="pl-model"><b>Um raciocínio possível:</b> ${T(c.e.modelo, c)}</p>`; answered = true; ok[i] = true; bar(); button("Continuar", true); return "reflexao"; };
  };

  const same = (a, b) => a.size === b.size && [...a].every((v) => b.has(v));
  R.marcar = (c) => {
    const e = c.e, want = new Set(T(e.alvo, c)), sel = new Set();
    const redraw = () => draw(c, { pieces: e.pecas && c.cfg ? pmap(c.cfg) : {}, cls: Object.fromEntries([...sel].map((v) => [v, "sel"])), dots: e.dots, grafo: e.grafo });
    const info = () => { area.innerHTML = `<p class="mut">${sel.size ? "Selecionadas: " + [...sel].sort().map((v) => (c.cfg.graph && c.cfg.graph.nodes.find((n) => n.id === v) || {}).label || v).join(", ") : "Toque na figura para selecionar."}</p>`; };
    redraw(); info();
    pergunta(() => ({ right: e.qualquer ? [...sel].every((v) => want.has(v)) : same(sel, want) }));
    onTap = (id) => {
      if (answered) return;
      if (e.qualquer) { sel.clear(); sel.add(id); } else sel.has(id) ? sel.delete(id) : sel.add(id);
      redraw(); info(); ready(sel.size > 0);
    };
  };

  R.ligar = (c) => {
    const e = c.e, key = ([a, b]) => [a, b].sort().join("|"), want = new Set(T(e.alvo, c).map(key)), have = new Set();
    let first = null;
    const base = c.cfg.graph ? { ...c, g: { ...c.g, E: [] } } : c;
    const redraw = () => draw(base, { edges: [...have].map((k) => k.split("|")), dots: true, cls: first ? { [first]: "sel" } : {} });
    const info = () => (area.innerHTML = `<p class="mut">Toque em dois pontos para ligar ou desligar. Ligações: ${have.size}</p>`);
    redraw(); info();
    pergunta(() => ({ right: same(have, want) }));
    onTap = (id) => {
      if (answered) return;
      if (!first) first = id;
      else { if (first !== id) { const k = key([first, id]); have.has(k) ? have.delete(k) : have.add(k); } first = null; }
      redraw(); info(); ready(have.size > 0);
    };
  };

  R.jogar = (c) => {
    const e = c.e, cfg = c.cfg, g = c.g;
    let cur, log, sel, cp, cpStart, hint, used = false, cps = null;
    if (e.pontos) {
      let st = { W: [...cfg.W], B: [...cfg.B] };
      cps = [];
      c.sol.moves.forEach((m, k) => { st = N.apply(st, m); if ((k + 1) % e.pontos.cada === 0 || k === c.sol.moves.length - 1) cps.push(st); });
    }
    const goal = () => (cps ? cps[cp] : N.goalOf(cfg));
    const forb = (col) => (cfg.forbid && cfg.forbid[col]) || [];
    const enough = () => log.length >= e.livre.movimentos && (!e.livre.duasCores || new Set(log.map((m) => m.c)).size === 2);
    const render = () => {
      const cls = {};
      Object.keys(cfg.forbid || {}).forEach((col) => forb(col).forEach((v) => (cls[v] = (cls[v] || "") + " forb")));
      if (sel) N.legalMoves(g, cur, cfg).filter((m) => m.f === sel).forEach((m) => (cls[m.t] = (cls[m.t] || "") + " nb"));
      if (sel) cls[sel] = (cls[sel] || "") + " sel";
      if (hint) cls[hint.t] = (cls[hint.t] || "") + " nb";
      const gl = e.livre ? { W: [], B: [] } : goal();
      draw(c, { pieces: pmap(cur), cls, marks: [...gl.W.map((id) => ({ id, kind: "W" })), ...gl.B.map((id) => ({ id, kind: "B" }))] });
      const extra = cps ? ` · Marca ${cp + 1} de ${cps.length} (até ${e.pontos.cada + e.pontos.folga} movimentos)` : cfg.forbid ? " · Casas listradas são proibidas" : "";
      $("#lic-score").textContent = `Movimentos: ${log.length}${extra}`;
    };
    area.innerHTML = `<p class="mut" id="lic-score"></p><div class="lic-row"><button type="button" class="pl-mini" id="lic-undo">Desfazer</button><button type="button" class="pl-mini" id="lic-rst">Reiniciar</button>${e.semDica || e.livre ? "" : '<button type="button" class="pl-mini" id="lic-hint">Dica (não vale ponto)</button>'}</div>`;
    const reset = () => { cur = { W: [...cfg.W], B: [...cfg.B] }; log = []; sel = hint = null; cp = cpStart = 0; say("", ""); render(); if (e.livre) button("Continuar", false); else ready(false); };
    const wrong = () => {
      const gl = goal();
      if ((cps && cp < cps.length - 1) || !(N.same(cur.W, gl.W) && N.same(cur.B, gl.B))) return true;
      if (cps && log.length - cpStart > e.pontos.cada + e.pontos.folga) return true;
      if (e.limite === "min" && log.length !== c.sol.min) return true;
      if (e.diferente && log[0].f === c.sol.moves[0].f && log[0].t === c.sol.moves[0].t) return true;
      return e.difereDe !== undefined && paths[e.difereDe + 1] === log.map((m) => m.f + m.t).join();
    };
    if (e.livre) atividade("Continuar", false);
    else pergunta(() => {
      paths[i] = log.map((m) => m.f + m.t).join();
      const bad = wrong();
      return { c: { ...c, n: log.length }, right: !bad && !used, msg: !bad && used ? "Você chegou lá com dica, por isso não conta como acerto." : "" };
    });
    onTap = (id) => {
      if (answered) return;
      hint = null;
      const here = cur.W.includes(id) ? "W" : cur.B.includes(id) ? "B" : null;
      if (here) { sel = sel === id ? null : id; return render(); }
      const m = sel && N.legalMoves(g, cur, cfg).find((x) => x.f === sel && x.t === id);
      if (!m) return say("info", sel ? "Esse movimento não é permitido." : "Toque primeiro numa peça.");
      cur = N.apply(cur, m); log.push(m); sel = null; say("", "");
      if (cps && cp < cps.length - 1) {
        const gl = goal();
        if (N.same(cur.W, gl.W) && N.same(cur.B, gl.B) && log.length - cpStart <= e.pontos.cada + e.pontos.folga) { cp++; cpStart = log.length; say("info", "Marca alcançada. Siga para a próxima."); }
      }
      render();
      if (e.livre) { if (enough()) { ok[i] = true; bar(); button("Continuar", true); answered = true; say("ok", `<b>Exploração concluída.</b> ${T(e.expl, c) || ""}`); } }
      else ready(true);
    };
    $("#lic-undo").onclick = () => { if (answered) return; const m = log.pop(); if (m) { cur[m.c] = cur[m.c].map((v) => (v === m.t ? m.f : v)); sel = hint = null; render(); ready(!e.livre && log.length > 0); } };
    $("#lic-rst").onclick = () => !answered && reset();
    const hb = $("#lic-hint");
    if (hb) hb.onclick = () => {
      if (answered) return;
      const r = N.solveFrom({ ...cfg, goal: goal() }, cur, { graph: g });
      if (r.status !== "ok") return say("info", "Desta posição não dá para chegar à meta. Desfaça ou reinicie.");
      if (!r.moves.length) return;
      used = true; hint = r.moves[0]; sel = hint.f; render();
      say("info", `Dica: mova de <b>${hint.f}</b> para <b>${hint.t}</b>.`);
    };
    reset();
  };

  R.julgar = (c) => {
    const e = c.e, items = e.itens(c), cfg = c.cfg;
    const truth = items.map((it) => { const p = N.play(cfg, it.moves, c.g); return p.bad ? { k: 1, err: p.bad.i + 1 } : { k: p.solved ? 0 : 2 }; });
    const ans = items.map(() => ({}));
    let who = 0, step = 0;
    const board = () => { let s = { W: [...cfg.W], B: [...cfg.B] }; for (const m of items[who].moves.slice(0, step)) { if (!N.legalMoves(c.g, s, cfg).some((x) => x.f === m.f && x.t === m.t && x.c === m.c)) break; s = N.apply(s, m); } draw(c, { pieces: pmap(s) }); };
    const full = () => ans.every((a, k) => a.k !== undefined && (a.k !== 1 || truth[k].k !== 1 || a.err));
    const render = () => {
      const it = items[who], a = ans[who], n = it.moves.length;
      board();
      area.innerHTML = `<div class="lic-row">${items.map((_, k) => `<button type="button" class="pl-mini${k === who ? " on" : ""}" data-view="${k}">Sequência ${k + 1}${ans[k].k !== undefined ? " ✓" : ""}</button>`).join("")}</div>
        <p class="mono">${it.moves.map((m, j) => (j === step - 1 ? `<b>${m.f}→${m.t}</b>` : `${m.f}→${m.t}`)).join(" ")}</p>
        <div class="lic-row"><button type="button" class="pl-mini" data-step="-1" aria-label="Movimento anterior">◀</button><span class="mut">${step}/${n}</span><button type="button" class="pl-mini" data-step="1" aria-label="Próximo movimento">▶</button></div>
        <div class="lic-row">${["Válida e resolve", "Tem lance ilegal", "Legal, não resolve"].map((t, k) => `<button type="button" class="pl-mini${a.k === k ? " on" : ""}" data-ans="${k}" aria-pressed="${a.k === k}">${t}</button>`).join("")}</div>
        ${a.k === 1 && truth[who].k === 1 ? `<div class="lic-row"><span class="mut">1º ilegal:</span>${it.moves.map((_, j) => `<button type="button" class="pl-mini${a.err === j + 1 ? " on" : ""}" data-err="${j + 1}">${j + 1}</button>`).join("")}</div>` : ""}`;
    };
    pergunta(() => ({ right: ans.every((a, k) => a.k === truth[k].k && (a.k !== 1 || a.err === truth[k].err)) }));
    area.onclick = (ev) => {
      const d = (ev.target.closest("button") || {}).dataset;
      if (!d) return;
      if (d.view) { who = +d.view; step = 0; }
      else if (d.step) step = Math.max(0, Math.min(items[who].moves.length, step + +d.step));
      else if (!answered && d.ans) ans[who] = { k: +d.ans };
      else if (!answered && d.err) ans[who].err = +d.err;
      render(); ready(full());
    };
    render();
  };

  R.montar = (c) => {
    const e = c.e, ini = T(e.inicio, c) || { rows: 3, cols: 4 }, p = e.permite || {};
    let rows = ini.rows, cols = ini.cols, removed = new Set(ini.removed || []), cut = cutSet(ini);
    let W = [...(ini.W || [])], B = [...(ini.B || [])], tool = p.pecas === false ? "aresta" : "W", pv = null;
    const cfgNow = () => ({ rows, cols, removed: [...removed], cut: [...cut].map((k) => k.split("|")), W, B });
    const redraw = () => {
      const cfg = cfgNow();
      draw({ ...c, cfg, g: N.build(cfg) }, { pieces: pmap({ W, B }), grafo: true, edgeTap: p.arestas, cut, marks: [...B.map((id) => ({ id, kind: "W" })), ...W.map((id) => ({ id, kind: "B" }))].filter((m) => !removed.has(m.id)) });
      $("#lic-cap").textContent = `${rows}×${cols} · ${W.length} brancas · ${B.length} pretas${cut.size ? ` · ${cut.size} cortada(s)` : ""}`;
    };
    const tb = (id, label) => `<button type="button" class="pl-mini" data-tool="${id}">${label}</button>`;
    const dimb = (k, label) => `<span class="mut">${label}</span><button type="button" class="pl-mini" data-dim="${k}" data-d="-1" aria-label="Menos ${label}">−</button><button type="button" class="pl-mini" data-dim="${k}" data-d="1" aria-label="Mais ${label}">+</button>`;
    area.innerHTML = `<p class="mut" id="lic-cap"></p>${p.dim ? `<div class="lic-row">${dimb("rows", "linhas")}${dimb("cols", "colunas")}</div>` : ""}
      <div class="lic-row">${p.pecas === false ? "" : tb("W", "♘ Branca") + tb("B", "♞ Preta")}${p.casas ? tb("casa", "Remover casa") : ""}${p.arestas ? tb("aresta", "Cortar aresta") : ""}<button type="button" class="pl-mini" id="lic-clrp">Limpar peças</button></div>
      ${e.prever ? '<div class="lic-row"><span class="mut">Sua previsão:</span><button type="button" class="pl-mini" data-pv="ok">Tem solução</button><button type="button" class="pl-mini" data-pv="no">Não tem</button></div>' : ""}`;
    const tools = () => { pressed("[data-tool]", (b) => b.dataset.tool === tool); pressed("[data-pv]", (b) => b.dataset.pv === pv); };
    area.onclick = (ev) => {
      const b = ev.target.closest("button");
      if (!b || answered) return;
      const d = b.dataset;
      if (d.tool) tool = d.tool;
      else if (d.pv) pv = d.pv;
      else if (d.dim) {
        const lim = (n) => Math.max(2, Math.min(5, n + +d.d));
        if (d.dim === "rows") rows = lim(rows); else cols = lim(cols);
        const fits = (v) => N.parse(v).r < rows && N.parse(v).c < cols;
        removed = new Set([...removed].filter(fits)); W = W.filter(fits); B = B.filter(fits); cut = new Set();
      } else if (b.id === "lic-clrp") { W = []; B = []; }
      say("", ""); tools(); redraw();
    };
    onTap = (id) => {
      if (answered) return;
      if (tool === "casa") {
        if (W.includes(id) || B.includes(id)) return say("info", "Tire a peça antes de remover a casa.");
        removed.has(id) ? removed.delete(id) : removed.add(id); cut = new Set([...cut].filter((k) => k.split("|").every((v) => !removed.has(v)))); return redraw();
      }
      if (tool === "W" || tool === "B") {
        if (removed.has(id)) return say("info", "Essa casa foi removida.");
        const o = tool === "W" ? B : W, me = tool === "W" ? W : B;
        if (o.includes(id)) return say("info", "A casa já tem uma peça da outra cor.");
        const k = me.indexOf(id);
        if (k >= 0) me.splice(k, 1); else if (me.length < (p.max || 3)) me.push(id); else return say("info", `No máximo ${p.max || 3} peças de cada cor.`);
        redraw();
      }
    };
    onEdge = (k) => { if (answered) return; if (tool !== "aresta") return say("info", 'Escolha "Cortar aresta" para tocar nas arestas.'); cut.has(k) ? cut.delete(k) : cut.add(k); redraw(); };
    pergunta(() => {
      const cfg = cfgNow(), no = (m) => (say("info", m), null);
      if (e.prever && !pv) return no("Faça sua previsão antes de verificar.");
      if (!W.length || W.length !== B.length) return no("Use o mesmo número (pelo menos 1) de peças brancas e pretas.");
      const errs = N.check(cfg); if (errs.length) return no(errs[0]);
      if (N.stateSpace(rows * cols - removed.size, W.length, B.length) > 400000) return no("Posições demais para a busca exata. Use menos peças ou um tabuleiro menor.");
      const sol = N.solve(cfg, { cap: 400000 });
      if (sol.status === "limit") return no("A busca passou do limite. Simplifique a instância.");
      const last = { cfg, sol };
      const right = !(e.prever && (pv === "ok") !== (sol.status === "ok")) && !(e.exige && e.exige({ cfg, sol, mem, base: ini }));
      if (e.guardar) mem[e.guardar] = last;
      return { c: { ...c, last }, right };
    });
    cta.disabled = false;
    tools(); redraw();
  };
  /* ---- visuais especiais ---- */
  function visual(c) {
    if (c.e.visual === "camadas") {
      const L = N.layers(c.cfg), max = Math.max(...L), w = 18, goalAt = c.sol.min;
      svg.setAttribute("viewBox", `0 0 ${L.length * w + 20} 130`);
      svg.setAttribute("aria-label", "Estados novos em cada camada da busca");
      svg.innerHTML = L.map((n, k) => `<rect class="bar${k === goalAt ? " hit" : ""}" x="${10 + k * w}" y="${110 - (n / max) * 95}" width="${w - 3}" height="${(n / max) * 95}"/><text x="${10 + k * w + (w - 3) / 2}" y="124" text-anchor="middle" class="bt">${k}</text>`).join("") + `<text x="10" y="10" class="bt">estados novos por número de movimentos (barra destacada = a meta)</text>`;
    }
  }

  /* ---------- Fluxo ---------- */
  function show() {
    onTap = onEdge = check = null; answered = false; area.onclick = null; area.innerHTML = ""; area.className = "pl-area"; svg.innerHTML = ""; say("", "");
    const e = E[i], c = mk(e);
    task.innerHTML = e.t === "explica" ? `<h1>${e.titulo}</h1>` : `<p class="lic-q">${T(e.texto, c)}</p>`;
    root.dataset.tipo = e.t;
    R[e.t](c);
    fig.hidden = !svg.innerHTML;
    bar();
  }
  function mount() {
    document.body.classList.remove("pl-ended");
    root.innerHTML = main;
    [svg, area, fb, task, cta, fig] = ["#bsvg", "#area", "#fb", "#ctask", "#lic-next", "#fig"].map((s) => $(s));
    svg.addEventListener("click", (ev) => {
      const ed = ev.target.closest("[data-edge]");
      if (ed && onEdge) return onEdge(ed.dataset.edge);
      const id = tapOf(ev);
      if (id && onTap) onTap(id);
    });
    svg.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { const id = tapOf(ev); if (id && onTap) { ev.preventDefault(); onTap(id); } } });
    cta.addEventListener("click", act);
    show();
  }
  /* Gancho de teste automatizado; não altera o comportamento. */
  G.licaoTest = { E, mk, mem, score, ok, get i() { return i; } };
  mount();
})(window.Graphos);
