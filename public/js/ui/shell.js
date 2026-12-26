/* Graphos / camada de compatibilidade das atividades (interface).
   Fornece às atividades herdadas do site antigo o que elas esperam do antigo main.js: seletor, ícones, links,
   modo livre, viewport SVG (zoom, arraste, toque), tabuleiro e peça do cavalo.
   Trechos extraídos sem alteração de lógica de js/main.js, js/estrutura.js e js/motion.js do site antigo (ver docs/atividades.md). */
window.Graphos = window.Graphos || {};
(function (G) {
  const $ = (s, r = document) => r.querySelector(s);
  G.$ = $;
  G.icon = (name) => (window.GraphosIcons || {})[name] || "";
  G.icons = (root = document) =>
    root.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = G.icon(el.dataset.icon);
    });

  /* Modo livre: a mesma atividade aberta como ferramenta, sem XP e sem alterar a trilha. */
  G.free = (() => {
    try { return new URLSearchParams(location.search).get("livre") === "1"; } catch (e) { return false; }
  })();

  /* Links: as atividades usam nomes do site antigo; aqui são traduzidos para o novo mapa de páginas.
     (As atividades ficam em paginas/fases/; os destinos gerais, um ou dois níveis acima.) */
  const DESTINOS = { "index.html": "../../index.html", "lab.html": "../laboratorio.html", "progresso.html": "../configuracoes.html" };
  G.href = (h) => {
    const base = h.split("?")[0].split("#")[0];
    if (DESTINOS[base]) return DESTINOS[base] + h.slice(base.length);
    return G.free && /^(explorar|caminhos|troca|laboratorio|combinatoria)\.html/.test(h) && !/livre=/.test(h) ? h + (h.includes("?") ? "&" : "?") + "livre=1" : h;
  };

  /* Animações: respeita a preferência do sistema. */
  G.reducedMotion = {
    get matches() {
      return (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || document.documentElement.dataset.motion === "reduce";
    },
    addEventListener() {},
  };
  /* Sem animação de transição entre vistas (o site antigo usava GSAP; aqui a vista troca de imediato). */
  G.morphSvg = (svg, render) => render();

  G.download = G.download || ((name, text, type = "text/plain") => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  G.knight = (x, y, s, color) => {
    const w = color === "W";
    return `<use href="#kn" class="k" x="${x}" y="${y}" width="${s}" height="${s}" fill="${w ? "var(--piece-light)" : "var(--piece-dark)"}" stroke="${w ? "var(--piece-dark)" : "var(--piece-light)"}" stroke-width="4" paint-order="stroke" stroke-linejoin="round"/>`;
  };

  /* Peça do cavalo (símbolo SVG reutilizado pelo tabuleiro). */
  const KN =
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="kn" viewBox="0 0 100 100"><path fill-rule="evenodd" d="M25 82C25 70 29 62 37 55C41 52 44 49 43 46C38 48 32 52 25 54C19 55 14 52 14 47C14 43 17 40 20 36C24 31 28 26 31 20L31 9L40 15C45 12 52 12 58 14C71 19 81 33 80 54C79 66 76 74 76 82Z M36 29a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0Z"/><rect x="19" y="82" width="62" height="11" rx="3.5"/></symbol></defs></svg>';
  document.body.insertAdjacentHTML("afterbegin", KN);

  /* Botões de zoom: ícones e posição junto às ferramentas do cartão. */
  document.querySelectorAll("[data-zoom]").forEach((b) => {
    b.innerHTML = G.icon({ in: "plus", out: "minus", fit: "corners-out" }[b.dataset.zoom]);
  });
  document.querySelectorAll(".card").forEach((card) => {
    const zoom = card.querySelector(".zb");
    const tools = card.querySelector(".tools");
    if (zoom && tools) tools.prepend(zoom);
  });
  G.icons();

  /* ---------- Viewport SVG: zoom, pan, toque, arraste de itens ---------- */
  /* ---------- Viewport SVG: zoom, pan, toque, arraste de itens ---------- */
  /* opções: fit() → viewBox; tap(id); drag(id,x,y) e dragEnd() para mover itens. */
  G.viewport = (svg, o) => {
    let vb = o.fit(),
      pan = null,
      moved = 0,
      pinch = 0,
      downId = null,
      dragging = false;
    const ptr = new Map();
    const apply = () =>
      svg.setAttribute("viewBox", vb.map((n) => +n.toFixed(2)).join(" "));
    const toSvg = (x, y) => {
      const p = svg.createSVGPoint();
      p.x = x;
      p.y = y;
      return p.matrixTransform(svg.getScreenCTM().inverse());
    };
    const zoom = (f, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2) => {
      vb = [cx - (cx - vb[0]) * f, cy - (cy - vb[1]) * f, vb[2] * f, vb[3] * f];
      apply();
    };
    const fit = () => {
      vb = o.fit();
      apply();
    };
    const idOf = (e) => {
      const g = e.target.closest("[data-id]");
      return g ? g.dataset.id : null;
    };

    svg.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const q = toSvg(e.clientX, e.clientY);
        zoom(e.deltaY > 0 ? 1.12 : 0.89, q.x, q.y);
      },
      { passive: false },
    );
    svg.addEventListener("pointerdown", (e) => {
      svg.setPointerCapture(e.pointerId);
      ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size === 1) {
        downId = idOf(e);
        pan = { x: e.clientX, y: e.clientY, vb: [...vb] };
        moved = 0;
        dragging = false;
      } else {
        pan = null;
        pinch = 0;
        moved = 99;
        downId = null;
      }
    });
    svg.addEventListener("pointermove", (e) => {
      if (!ptr.has(e.pointerId)) return;
      ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size === 2) {
        const [a, b] = [...ptr.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) {
          const q = toSvg((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          zoom(pinch / d, q.x, q.y);
        }
        pinch = d;
        return;
      }
      if (!pan) return;
      const dx = e.clientX - pan.x,
        dy = e.clientY - pan.y;
      moved = Math.max(moved, Math.hypot(dx, dy));
      if (moved <= 6) return;
      if (downId && o.drag) {
        const q = toSvg(e.clientX, e.clientY);
        dragging = true;
        o.drag(downId, q.x, q.y);
        return;
      }
      const k =
        1 / Math.min(svg.clientWidth / pan.vb[2], svg.clientHeight / pan.vb[3]);
      vb = [pan.vb[0] - dx * k, pan.vb[1] - dy * k, pan.vb[2], pan.vb[3]];
      apply();
    });
    const finish = (e, cancelled) => {
      ptr.delete(e.pointerId);
      if (ptr.size) return;
      const id = downId,
        tap = !cancelled && moved <= 6 && id;
      pinch = 0;
      pan = null;
      downId = null;
      if (dragging) {
        dragging = false;
        if (o.dragEnd) o.dragEnd();
      } else if (tap && o.tap) o.tap(id);
    };
    svg.addEventListener("pointerup", (e) => finish(e, false));
    svg.addEventListener("pointercancel", (e) => finish(e, true));
    svg.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const id = idOf(e);
      if (!id) return;
      e.preventDefault();
      if (o.tap) o.tap(id);
      setTimeout(() => {
        const n = svg.querySelector(`[data-id="${id}"]`);
        if (n) n.focus();
      });
    });
    const box = svg.closest(".card") || svg.closest(".cv");
    if (box)
      box.querySelectorAll("[data-zoom]").forEach((b) =>
        b.addEventListener("click", () => {
          const a = b.dataset.zoom;
          if (a === "fit") fit();
          else zoom(a === "in" ? 0.8 : 1.25);
        }),
      );
    apply();
    return { fit, zoom };
  };

  /* ---------- Tabuleiro (renderização compartilhada) ---------- */
  const C = 50; // lado de uma casa no sistema de coordenadas do SVG (js/estrutura.js, linha 3)
  G.board = {
    fit: (s) => [-4, -4, s.cols * C + 8, s.rows * C + 8],
    center: (r, c) => [c * C + C / 2, r * C + C / 2],
    /* opções: cls(id), edges, edgeCls(a,b), vertices, pieces {id:'W'|'B'}, editable */
    render(svg, p, o = {}) {
      const { rows, cols, active } = p.structure, act = new Set(active), cls = o.cls || (() => '');
      const pieces = o.pieces || {}, xy = {};
      if (o.graph) { // grafo: um vértice circular por casa ativa, na posição da casa
        const els = G.elements(p.structure);
        els.forEach((e) => (xy[e.id] = G.board.center(e.r, e.c)));
        const ed = (o.edges || []).map(([a, b]) => `<line class="e${o.edgeCls ? o.edgeCls(a, b) : ''}" x1="${xy[a][0]}" y1="${xy[a][1]}" x2="${xy[b][0]}" y2="${xy[b][1]}"/>`);
        const hi = ed.filter((x) => /class="e (s|p)/.test(x)), lo = ed.filter((x) => !/class="e (s|p)/.test(x));
        const nodes = els.map((e) => `<g class="cell n ${pieces[e.id] || ''}${cls(e.id)}" data-id="${e.id}" tabindex="0" role="button" aria-label="Vértice ${e.id}"><circle cx="${xy[e.id][0]}" cy="${xy[e.id][1]}" r="17"/><text x="${xy[e.id][0]}" y="${xy[e.id][1] + 4}">${e.id}</text></g>`);
        svg.innerHTML = lo.join('') + hi.join('') + nodes.join('');
        return;
      }
      let cells = '', dots = '', pcs = '', outlines = '';
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const id = G.cellId(r, c), on = act.has(id);
        xy[id] = G.board.center(r, c);
        cells += `<g class="cell${on ? cls(id) : ''}" data-id="${id}"${on || o.editable ? ` tabindex="0" role="button" aria-label="Casa ${id}${on ? '' : ' removida'}"` : ''}>` +
          `<rect x="${c * C}" y="${r * C}" width="${C}" height="${C}" class="${on ? ((r + c) % 2 ? 'dk' : 'lt') : 'void'}"/>` +
          (on ? `<text class="id" x="${c * C + 4}" y="${r * C + 11}">${id}</text>` : '') + '</g>';
        if (on && o.vertices) dots += `<circle class="vx" cx="${xy[id][0]}" cy="${xy[id][1]}" r="4.5"/>`;
        if (on && /\b(sel|nb|pth)\b/.test(cls(id))) outlines += `<g class="${cls(id)}" aria-hidden="true" pointer-events="none"><rect x="${c*C+1.5}" y="${r*C+1.5}" width="${C-3}" height="${C-3}" fill="none" rx="1"/></g>`;
        if (pieces[id]) pcs += G.knight(c * C + C * 0.1, r * C + C * 0.06, C * 0.8, pieces[id]).replace('<use ', `<use data-piece="${id}" `);
      }
      const edges = (o.edges || []).map(([a, b]) =>
        `<line class="e${o.edgeCls ? o.edgeCls(a, b) : ''}" x1="${xy[a][0]}" y1="${xy[a][1]}" x2="${xy[b][0]}" y2="${xy[b][1]}"/>`).join('');
      svg.innerHTML = cells + edges + dots + pcs + outlines;
    },
  };

  /* Links de contexto das fases (campos "lab" e "pesquisa" dos dados): só aparecem para páginas já migradas.
     As etapas da bancada (estrutura, grafo, análise, solução) e a Pesquisa entram em etapas futuras. */
  if (G.jornada) {
    const PORTADAS = /^(licao|explorar|caminhos|pecas|redes|troca|laboratorio|combinatoria|lab|index|progresso)\.html/;
    G.jornada.PHASES.forEach((p) => {
      ["lab", "pesquisa"].forEach((k) => {
        if (!p[k]) return;
        try { p[k] = PORTADAS.test(p[k].href) ? Object.assign({}, p[k], { href: G.href(p[k].href) }) : null; }
        catch (e) { /* dados protegidos: mantém como está */ }
      });
    });
  }
})(window.Graphos);
