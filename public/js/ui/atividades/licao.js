/* Graphos / licao: motor das atividades guiadas da trilha (seções 1-3 novas, 4.2, 5-8 novas).
   Cada fase é uma lista de ETAPAS declaradas em js/licao-dados.js. Tipos de etapa:
     escolha  pergunta de múltipla escolha        numero  resposta numérica
     marcar   tocar em casas/vértices             ligar   construir arestas tocando dois vértices
     jogar    mover peças (meta, mínimo, pontos)  julgar  avaliar sequências de movimentos
     montar   editar uma instância e calcular     texto   justificativa escrita
   Toda verdade matemática (mínimo, impossibilidade, contagens) é CALCULADA por G.guarini (busca exaustiva),
   nunca digitada. A fase conclui quando todas as etapas são concluídas: evidência "lic:<fase>". */
(function (G) {
  if (document.body.dataset.page !== "licao" || (G.fase && G.fase.blocked)) return;
  const N = G.guarini, D = G.licoes || {}, Jor = G.jornada, $ = G.$;
  const phase = G.fase && G.fase.focus, def = phase && D[phase.id];
  const work = $(".work");
  if (!def) { if (work) work.innerHTML = '<p class="empty">Esta fase ainda não tem atividade.</p>'; return; }
  const E = def.etapas, ok = E.map(() => false), mem = {}, paths = {};
  let i = 0, sent = false;
  const svg = $("#bsvg"), area = $("#area"), fb = $("#fb"), task = $("#ctask"), cta = $("#lic-next"), prog = $("#lic-prog");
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
  svg.addEventListener("click", (ev) => {
    const ed = ev.target.closest("[data-edge]");
    if (ed && onEdge) return onEdge(ed.dataset.edge);
    const id = tapOf(ev);
    if (id && onTap) onTap(id);
  });
  svg.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { const id = tapOf(ev); if (id && onTap) { ev.preventDefault(); onTap(id); } } });

  /* ---------- Conclusão ---------- */
  function done(msg) {
    ok[i] = true;
    if (msg) say("ok", msg);
    sync();
  }
  function sync() {
    prog.innerHTML = E.map((_, k) => `<li class="${ok[k] ? "is-done" : ""}${k === i ? " is-cur" : ""}" aria-label="Etapa ${k + 1}${ok[k] ? " concluída" : ""}${k === i ? " (atual)" : ""}"></li>`).join("");
    const last = i === E.length - 1;
    cta.disabled = !ok[i];
    cta.textContent = last ? "Concluir fase" : "Continuar";
    if (ok.every(Boolean) && !sent) { sent = true; if (Jor && !Jor.isFree()) Jor.evidence("lic:" + phase.id); }
  }
  cta.addEventListener("click", () => {
    if (cta.disabled) return;
    if (i < E.length - 1) { i++; show(); }
    else location.href = G.href ? G.href("index.html") : "index.html";
  });

  /* ---------- Tipos de etapa ---------- */
  const R = {};
  const opts = (c) => T(c.e.opcoes, c);

  R.escolha = (c) => {
    const e = c.e, list = opts(c), right = T(e.certa, c);
    if (e.visual) visual(c); else if (c.cfg) draw(c, { pieces: !e.semPecas ? pmap({ W: c.cfg.W, B: c.cfg.B }) : {}, cut: new Set((c.cfg.cut || []).map((x) => x.slice().sort().join("|"))), grafo: e.grafo });
    area.innerHTML = `<div class="lic-opts" role="group">${list.map((t, k) => `<button type="button" class="choice" data-k="${k}">${t}</button>`).join("")}</div>`;
    area.onclick = (ev) => {
      const b = ev.target.closest("[data-k]");
      if (!b || ok[i]) return;
      const k = +b.dataset.k;
      if (right === "qualquer") { mem.escolha = list[k]; area.querySelectorAll(".choice").forEach((x, j) => x.classList.toggle("on", j === k)); return done(T(e.expl, c) || "Registrado."); }
      if (k === right) {
        area.querySelectorAll(".choice").forEach((x, j) => x.classList.toggle("on", j === k));
        done(`<b>Correto.</b> ${T(e.expl, c) || ""}`);
      } else say("bad", `<b>Ainda não.</b> ${T(e.errado, c) || "Releia o enunciado e observe a figura."}`);
    };
  };

  R.numero = (c) => {
    const e = c.e;
    if (e.visual) visual(c); else if (c.cfg) draw(c, { pieces: pmap({ W: c.cfg.W, B: c.cfg.B }), grafo: e.grafo, dots: e.dots });
    area.innerHTML = `<label class="lic-num">Sua resposta <input id="lic-in" type="number" inputmode="numeric" min="0"/></label><button type="button" class="btn p sm" id="lic-ver">Verificar</button>`;
    const check = () => {
      if (ok[i]) return;
      const v = $("#lic-in").value;
      if (v === "") return say("info", "Digite um número.");
      if (Number(v) === T(e.valor, c)) done(`<b>Correto.</b> ${T(e.expl, c) || ""}`);
      else say("bad", `<b>Ainda não.</b> ${T(e.errado, c) || "Confira a contagem e tente de novo."}`);
    };
    $("#lic-ver").onclick = check;
    $("#lic-in").onkeydown = (ev) => ev.key === "Enter" && check();
  };

  R.texto = (c) => {
    const e = c.e, min = e.min || 40;
    if (c.cfg) draw(c, { pieces: pmap({ W: c.cfg.W, B: c.cfg.B }) }); else svg.innerHTML = "";
    area.innerHTML = `<label class="lic-txt">Explique com suas palavras<textarea id="lic-t" rows="4" maxlength="800" placeholder="Escreva seu raciocínio…"></textarea></label><p class="mut" id="lic-cnt">0 / ${min} caracteres no mínimo</p><button type="button" class="btn p sm" id="lic-send" disabled>Enviar justificativa</button>`;
    const t = $("#lic-t");
    t.oninput = () => { const n = t.value.trim().length; $("#lic-cnt").textContent = `${n} / ${min} caracteres no mínimo`; $("#lic-send").disabled = n < min || ok[i]; };
    $("#lic-send").onclick = () => done(`Justificativa registrada. <b>Compare com este raciocínio:</b> ${T(e.modelo, c)}`);
  };

  R.marcar = (c) => {
    const e = c.e, want = new Set(T(e.alvo, c)), sel = new Set();
    const redraw = () => draw(c, { pieces: e.pecas && c.cfg ? pmap({ W: c.cfg.W, B: c.cfg.B }) : {}, cls: Object.fromEntries([...sel].map((v) => [v, "sel"])), dots: e.dots, grafo: e.grafo });
    redraw();
    area.innerHTML = `<p class="mut" id="lic-sel"></p><button type="button" class="btn p sm" id="lic-ver">Verificar</button> <button type="button" class="btn sm" id="lic-clr">Limpar</button>`;
    const info = () => ($("#lic-sel").textContent = sel.size ? `Selecionadas: ${[...sel].sort().join(", ")}` : "Nada selecionado.");
    info();
    onTap = (id) => {
      if (ok[i]) return;
      if (c.g && !c.g.adj[id]) return say("info", `${id} não existe neste tabuleiro.`);
      if (e.qualquer) {
        if (want.has(id)) { sel.add(id); redraw(); return done(`<b>Correto.</b> ${T(e.expl, c) || ""}`); }
        return say("bad", `<b>${id} não serve.</b> ${T(e.errado, c) || "Lembre-se do deslocamento em L."}`);
      }
      sel.has(id) ? sel.delete(id) : sel.add(id);
      redraw(); info();
    };
    $("#lic-clr").onclick = () => { sel.clear(); redraw(); info(); };
    $("#lic-ver").onclick = () => {
      if (ok[i] || e.qualquer) return;
      const miss = [...want].filter((v) => !sel.has(v)), extra = [...sel].filter((v) => !want.has(v));
      if (!miss.length && !extra.length) done(`<b>Correto.</b> ${T(e.expl, c) || ""}`);
      else say("bad", `<b>Ainda não.</b> ${extra.length ? `Há ${extra.length} marcada${extra.length > 1 ? "s" : ""} a mais. ` : ""}${miss.length ? `Faltam ${miss.length}. ` : ""}${T(e.errado, c) || ""}`);
    };
  };

  R.ligar = (c) => {
    const e = c.e, key = ([a, b]) => [a, b].sort().join("|"), want = new Set(T(e.alvo, c).map(key)), have = new Set();
    let first = null;
    const redraw = () => {
      const list = [...have].map((k) => k.split("|"));
      draw(c, { edges: list, dots: true, cls: first ? { [first]: "sel" } : {}, grafo: false, pieces: {} });
    };
    const base = c.cfg.graph ? { ...c, g: { ...c.g, E: [] } } : c;
    const redraw2 = () => { const list = [...have].map((k) => k.split("|")); draw(base, { edges: list, dots: true, cls: first ? { [first]: "sel" } : {} }); };
    redraw2();
    area.innerHTML = `<p class="mut" id="lic-sel"></p><button type="button" class="btn p sm" id="lic-ver">Verificar</button> <button type="button" class="btn sm" id="lic-clr">Limpar</button>`;
    const info = () => ($("#lic-sel").textContent = `${have.size} ${have.size === 1 ? "aresta construída" : "arestas construídas"}. Toque em dois vértices para ligá-los (ou desligá-los).`);
    info();
    onTap = (id) => {
      if (ok[i]) return;
      if (!first) { first = id; return redraw2(); }
      if (first === id) { first = null; return redraw2(); }
      const k = key([first, id]);
      have.has(k) ? have.delete(k) : have.add(k);
      first = null; redraw2(); info();
    };
    $("#lic-clr").onclick = () => { have.clear(); first = null; redraw2(); info(); };
    $("#lic-ver").onclick = () => {
      if (ok[i]) return;
      const miss = [...want].filter((k) => !have.has(k)), extra = [...have].filter((k) => !want.has(k));
      if (!miss.length && !extra.length) done(`<b>Correto.</b> ${T(e.expl, c) || ""}`);
      else say("bad", `<b>Ainda não.</b> ${extra.length ? `${extra.length} aresta${extra.length > 1 ? "s" : ""} não ${extra.length > 1 ? "existem" : "existe"} no problema. ` : ""}${miss.length ? `Faltam ${miss.length}. ` : ""}${T(e.errado, c) || ""}`);
    };
  };

  /* ---- jogar: mover peças ---- */
  R.jogar = (c) => {
    const e = c.e, cfg = c.cfg, g = c.g;
    let cur = { W: [...cfg.W], B: [...cfg.B] }, log = [], sel = null, cp = 0, cpStart = 0, hintMove = null, cps = null;
    if (e.pontos) {
      let st = { W: [...cfg.W], B: [...cfg.B] };
      cps = [];
      c.sol.moves.forEach((m, k) => { st = N.apply(st, m); if ((k + 1) % e.pontos.cada === 0 || k === c.sol.moves.length - 1) cps.push(st); });
    }
    const goal = () => (cps ? cps[cp] : N.goalOf(cfg));
    const forb = (col) => (cfg.forbid && cfg.forbid[col]) || [];
    const render = () => {
      const cls = {};
      Object.keys(cfg.forbid || {}).forEach((col) => forb(col).forEach((v) => (cls[v] = (cls[v] || "") + " forb")));
      if (sel) N.legalMoves(g, cur, cfg).filter((m) => m.f === sel).forEach((m) => (cls[m.t] = (cls[m.t] || "") + " nb"));
      if (sel) cls[sel] = (cls[sel] || "") + " sel";
      if (hintMove) cls[hintMove.t] = (cls[hintMove.t] || "") + " nb";
      const gl = e.livre ? { W: [], B: [] } : goal();
      const marks = [...gl.W.map((id) => ({ id, kind: "W" })), ...gl.B.map((id) => ({ id, kind: "B" }))];
      draw(c, { pieces: pmap(cur), cls, marks });
      const lines = [`Movimentos: <b>${log.length}</b>`];
      if (cps) lines.push(`Etapa <b>${cp + 1}/${cps.length}</b>: até ${e.pontos.cada + e.pontos.folga} movimentos`);
      if (e.livre) lines.push(`Movimentos legais agora: <b>${N.legalMoves(g, cur, cfg).length}</b>`);
      $("#lic-score").innerHTML = lines.join(" · ");
    };
    area.innerHTML = `<p class="lic-score" id="lic-score"></p>${cfg.forbid ? `<p class="mut">Casas proibidas (listradas): ${["W", "B"].filter((k) => forb(k).length).map((k) => `${k === "W" ? "brancas" : "pretas"} não entram em ${forb(k).join(", ")}`).join("; ")}.</p>` : ""}<div class="lic-row"><button type="button" class="btn sm" id="lic-undo">Desfazer</button> <button type="button" class="btn sm" id="lic-rst">Reiniciar</button>${e.semDica ? "" : ' <button type="button" class="btn sm" id="lic-hint">Dica</button>'}</div>`;
    const reset = () => { cur = { W: [...cfg.W], B: [...cfg.B] }; log = []; sel = null; cp = 0; cpStart = 0; hintMove = null; render(); };
    const afterMove = () => {
      const gl = goal();
      if (e.livre) {
        const cores = new Set(log.map((m) => m.c));
        if (log.length >= e.livre.movimentos && (!e.livre.duasCores || cores.size === 2)) done(`<b>Exploração concluída.</b> ${T(e.expl, c) || ""}`);
        else say("info", `Faça ${Math.max(0, e.livre.movimentos - log.length)} movimento(s) a mais${e.livre.duasCores && cores.size < 2 ? " e mova as duas cores" : ""}.`);
        return;
      }
      if (!(N.same(cur.W, gl.W) && N.same(cur.B, gl.B))) {
        if (cps && log.length - cpStart > e.pontos.cada + e.pontos.folga) say("bad", "Você passou do orçamento desta etapa. Use <b>Desfazer</b> e planeje o caminho até as marcas.");
        else say("info", "Continue.");
        return;
      }
      if (cps && cp < cps.length - 1) { cp++; cpStart = log.length; hintMove = null; render(); return say("ok", `<b>Etapa alcançada.</b> Próxima marca no tabuleiro (${cp + 1}/${cps.length}).`); }
      const sol = e.pontos || e.sempreMin ? null : null;
      if (e.limite === "min" && log.length !== c.sol.min) { say("bad", `Resolvido em <b>${log.length}</b> movimentos, mas o mínimo é <b>${c.sol.min}</b>. Reinicie e procure um caminho mais curto.`); return; }
      if (e.diferente) {
        const r = c.sol.moves[0];
        if (log[0].f === r.f && log[0].t === r.t) { say("bad", `Você começou igual à solução de referência (${r.f} → ${r.t}). Reinicie e comece de outro jeito.`); return; }
      }
      if (e.difereDe !== undefined && paths[e.difereDe] === log.map((m) => m.f + m.t).join()) { say("bad", "Esse caminho é idêntico ao da etapa anterior. Procure outro."); return; }
      paths[i] = log.map((m) => m.f + m.t).join();
      done(`<b>Resolvido em ${log.length} movimentos.</b> ${T(e.expl, { ...c, n: log.length }) || ""}`);
    };
    onTap = (id) => {
      if (ok[i]) return;
      hintMove = null;
      const here = cur.W.includes(id) ? "W" : cur.B.includes(id) ? "B" : null;
      if (sel && !here) {
        const m = N.legalMoves(g, cur, cfg).find((x) => x.f === sel && x.t === id);
        if (m) { cur = N.apply(cur, m); log.push(m); sel = null; render(); return afterMove(); }
        const gone = (cfg.removed || []).includes(id);
        return say("bad", gone ? `A casa ${id} não existe neste tabuleiro.` : !g.adj[sel] || !g.adj[sel].includes(id) ? `${sel} e ${id} não estão ligadas: o salto precisa ser em L${cfg.cut || cfg.graph ? " e a ligação precisa existir" : ""}.` : forb(cur.W.includes(sel) ? "W" : "B").includes(id) ? `${id} é proibida para esta cor.` : "Esse movimento não é permitido.");
      }
      if (here) { sel = sel === id ? null : id; render(); return say("info", sel ? `Peça em ${id} selecionada. Toque numa casa marcada.` : "Seleção removida."); }
      say("info", "Toque primeiro numa peça.");
    };
    $("#lic-undo").onclick = () => { if (ok[i]) return; const m = log.pop(); if (m) { cur[m.c] = cur[m.c].map((v) => (v === m.t ? m.f : v)); sel = null; hintMove = null; render(); say("info", "Movimento desfeito."); } };
    $("#lic-rst").onclick = () => { if (ok[i]) return; reset(); say("info", "Nova tentativa."); };
    const hb = $("#lic-hint");
    if (hb) hb.onclick = () => {
      if (ok[i]) return;
      const gl = goal(), r = N.solveFrom({ ...cfg, goal: gl }, cur, { graph: g });
      if (r.status !== "ok") return say("bad", "A partir desta posição a meta não pode mais ser alcançada. Use Desfazer ou Reiniciar.");
      if (!r.moves.length) return;
      hintMove = r.moves[0]; sel = hintMove.f; render();
      say("info", `Dica: mova de <b>${hintMove.f}</b> para <b>${hintMove.t}</b>. Faltam ${r.min} movimentos no mínimo a partir daqui.`);
    };
    reset();
    say("info", e.livre ? "Toque numa peça e depois numa casa destacada." : "Toque numa peça e depois numa casa destacada. As marcas pequenas mostram a meta.");
  };

  /* ---- julgar: avaliar sequências ---- */
  R.julgar = (c) => {
    const e = c.e, items = e.itens(c), cfg = c.cfg;
    const truth = items.map((it) => { const p = N.play(cfg, it.moves, c.g); return p.bad ? { k: 1, err: p.bad.i } : { k: p.solved ? 0 : 2 }; });
    let who = 0, step = 0;
    const cur = () => { const st = { W: [...cfg.W], B: [...cfg.B] }; let s = st; for (let k = 0; k < step; k++) { const m = items[who].moves[k]; if (!N.legalMoves(c.g, s, cfg).some((x) => x.f === m.f && x.t === m.t && x.c === m.c)) break; s = N.apply(s, m); } return s; };
    const show1 = () => { draw(c, { pieces: pmap(cur()) }); $("#lic-step").textContent = `Sequência ${who + 1}, movimento ${step}/${items[who].moves.length}`; };
    area.innerHTML = items.map((it, k) => `<fieldset class="lic-item"><legend>Sequência ${k + 1}</legend><p class="mono">${it.moves.map((m, j) => `${j + 1}. ${m.f}→${m.t}`).join("  ")}</p><button type="button" class="btn sm" data-view="${k}">Ver no tabuleiro</button> <select data-ans="${k}" aria-label="Avaliação da sequência ${k + 1}"><option value="">Escolha…</option><option value="0">Válida e resolve o problema</option><option value="1">Tem um movimento ilegal</option><option value="2">Só movimentos legais, mas não resolve</option></select>${truth[k].k === 1 ? ` <label>Primeiro movimento ilegal: nº <input type="number" min="1" data-err="${k}" style="width:4.5em"/></label>` : ""}</fieldset>`).join("") +
      `<div class="lic-row"><button type="button" class="btn sm" id="lic-prev">◀</button> <span id="lic-step" class="mut"></span> <button type="button" class="btn sm" id="lic-nxt">▶</button> <button type="button" class="btn p sm" id="lic-ver">Verificar</button></div>`;
    area.onclick = (ev) => { const b = ev.target.closest("[data-view]"); if (b) { who = +b.dataset.view; step = 0; show1(); } };
    $("#lic-prev").onclick = () => { step = Math.max(0, step - 1); show1(); };
    $("#lic-nxt").onclick = () => { step = Math.min(items[who].moves.length, step + 1); show1(); };
    $("#lic-ver").onclick = () => {
      if (ok[i]) return;
      const bad = [];
      items.forEach((_, k) => {
        const a = area.querySelector(`[data-ans="${k}"]`).value;
        if (a === "" || +a !== truth[k].k) bad.push(`Sequência ${k + 1}`);
        else if (truth[k].k === 1) { const n = area.querySelector(`[data-err="${k}"]`).value; if (+n !== truth[k].err + 1) bad.push(`Sequência ${k + 1} (nº do movimento ilegal)`); }
      });
      if (!bad.length) done(`<b>Correto.</b> ${T(e.expl, c) || ""}`);
      else say("bad", `<b>Revise:</b> ${bad.join("; ")}. Use <i>Ver no tabuleiro</i> e ande pelos movimentos com ◀ ▶.`);
    };
    show1();
  };

  /* ---- montar: editar e calcular uma instância ---- */
  R.montar = (c) => {
    const e = c.e, ini = T(e.inicio, c) || { rows: 3, cols: 4 }, p = e.permite || {};
    let rows = ini.rows, cols = ini.cols, removed = new Set(ini.removed || []), cut = new Set((ini.cut || []).map((x) => x.slice().sort().join("|")));
    let W = [...(ini.W || [])], B = [...(ini.B || [])], tool = p.pecas === false ? "aresta" : "W", pred = null, last = null;
    const cfgNow = () => ({ rows, cols, removed: [...removed], cut: [...cut].map((k) => k.split("|")), W, B });
    const cx = () => { const cfg = cfgNow(); return { ...c, cfg, g: N.build(cfg) }; };
    const redraw = () => {
      const k = cx();
      draw(k, { pieces: pmap({ W, B }), grafo: true, edgeTap: p.arestas, cut, marks: [...B.map((id) => ({ id, kind: "W" })), ...W.map((id) => ({ id, kind: "B" }))].filter((m) => !removed.has(m.id)) });
      $("#lic-cap").textContent = `${rows}×${cols} · ${rows * cols - removed.size} casas · ${W.length} brancas · ${B.length} pretas${cut.size ? ` · ${cut.size} aresta(s) cortada(s)` : ""}`;
    };
    const sel = (id, v, a, b) => `<label>${id}<select id="${id}">${[2, 3, 4, 5].map((n) => `<option${n === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
    area.innerHTML = `<p class="mut" id="lic-cap"></p><div class="lic-row">${p.dim ? `<label>Linhas <select id="lr">${[2, 3, 4, 5].map((n) => `<option${n === rows ? " selected" : ""}>${n}</option>`).join("")}</select></label> <label>Colunas <select id="lc">${[2, 3, 4, 5].map((n) => `<option${n === cols ? " selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}</div>
      <div class="seg lic-tools" id="lic-tools">${p.pecas === false ? "" : '<button type="button" data-tool="W">♘ Branca</button><button type="button" data-tool="B">♞ Preta</button>'}${p.casas ? '<button type="button" data-tool="casa">Remover casa</button>' : ""}${p.arestas ? '<button type="button" data-tool="aresta">Cortar aresta</button>' : ""}</div>
      ${e.prever ? '<div class="lic-pred" role="group" aria-label="Sua previsão"><b>Antes de calcular, preveja:</b> <label><input type="radio" name="pv" value="ok"> tem solução</label> <label><input type="radio" name="pv" value="no"> não tem solução</label></div>' : ""}
      <div class="lic-row"><button type="button" class="btn p sm" id="lic-calc">Calcular</button> <button type="button" class="btn sm" id="lic-clrp">Limpar peças</button></div><div id="lic-res" class="lic-res"></div>`;
    const tools = () => area.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === tool)));
    tools();
    $("#lic-tools").onclick = (ev) => { const b = ev.target.closest("[data-tool]"); if (b) { tool = b.dataset.tool; tools(); } };
    const dim = () => { rows = +$("#lr").value; cols = +$("#lc").value; removed = new Set([...removed].filter((v) => N.parse(v).r < rows && N.parse(v).c < cols)); const ok2 = (v) => N.parse(v).r < rows && N.parse(v).c < cols; W = W.filter(ok2); B = B.filter(ok2); cut = new Set(); redraw(); };
    if (p.dim) { $("#lr").onchange = dim; $("#lc").onchange = dim; }
    $("#lic-clrp").onclick = () => { W = []; B = []; redraw(); };
    onTap = (id) => {
      if (ok[i] && !e.reabrir) return;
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
    onEdge = (k) => { if (tool !== "aresta") return say("info", 'Escolha "Cortar aresta" para tocar nas arestas.'); cut.has(k) ? cut.delete(k) : cut.add(k); redraw(); };
    $("#lic-calc").onclick = () => {
      const cfg = cfgNow(), res = $("#lic-res");
      const pv = (area.querySelector('input[name="pv"]:checked') || {}).value;
      if (e.prever && !pv) return say("info", "Faça sua previsão antes de calcular.");
      if (!W.length || W.length !== B.length) return say("bad", "Use o mesmo número (pelo menos 1) de peças brancas e pretas.");
      const errs = N.check(cfg); if (errs.length) return say("bad", errs[0]);
      if (N.stateSpace(rows * cols - removed.size, W.length, B.length) > 400000) return say("bad", "Posições demais para a busca exata. Use menos peças ou um tabuleiro menor.");
      const sol = N.solve(cfg, { cap: 400000 });
      if (sol.status === "limit") return say("bad", "A busca passou do limite; não posso afirmar o resultado. Simplifique a instância.");
      last = { cfg, sol };
      res.innerHTML = sol.status === "ok" ? `<b>Tem solução.</b> Mínimo: <b>${sol.min}</b> movimentos. Existem ${fmt(sol.countMin)} sequências mínimas diferentes. (A busca examinou ${fmt(sol.states)} posições.)` : `<b>Não tem solução.</b> A busca exaustiva percorreu todas as ${fmt(sol.reachable)} posições alcançáveis e nenhuma é a meta.`;
      if (e.prever && (pv === "ok") !== (sol.status === "ok")) return say("bad", "<b>Sua previsão não bateu com o cálculo.</b> Observe a estrutura do tabuleiro e tente de novo (ou mude o desafio).");
      const err = e.exige ? e.exige({ cfg, sol, mem, base: ini }) : null;
      if (err) return say("bad", err);
      if (e.guardar) mem[e.guardar] = last;
      done(`<b>Instância válida.</b> ${T(e.expl, { ...c, last }) || ""}`);
    };
    redraw();
    say("info", e.dica || "Monte a instância e toque em Calcular.");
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
    onTap = null; onEdge = null; area.onclick = null; area.innerHTML = ""; svg.innerHTML = "";
    const e = E[i], c = mk(e);
    task.innerHTML = `<p class="eyebrow">Etapa ${i + 1} de ${E.length}${e.titulo ? " · " + e.titulo : ""}</p><p class="lic-q">${T(e.texto, c)}</p>`;
    say("info", "Responda para continuar.");
    R[e.t](c);
    sync();
    if (ok[i]) say("ok", "Etapa já concluída.");
  }
  /* Gancho de teste automatizado (qa/licoes-check.py); não altera o comportamento. */
  G.licaoTest = { E, mk, R, mem, get i() { return i; }, ok };
  show();
})(window.Graphos);
