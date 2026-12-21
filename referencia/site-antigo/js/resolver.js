/* Graphos / resolver: casca do "modo resolução" das atividades da trilha.
   Durante um desafio a tela tem só o essencial: barra de saída e progresso, a instrução, a
   interação e uma área de ação no rodapé (retorno + botão principal). Tudo o mais — objetivo,
   conceito, outras etapas, opções de visualização, tema — fica numa folha de ajuda aberta
   sob demanda.

   Não cria lógica de atividade: reaproveita os elementos que a página já tem (#ctask, #fb,
   #c-answer, .panel, .tools, #fase-banner, #fase-notes) e apenas os reposiciona, de modo que
   os módulos existentes continuem escrevendo neles pelos mesmos ids.

   Uso (ver js/explorar.js):
     const S = G.resolver.mount({ back: "index.html", onAction });
     S.progress([{ state: "done" | "current" | "todo" | "locked", label }]);
     S.action({ label, enabled, kind: "verify" | "next" | "finish", attrs });   */
(function (G) {
  const $ = G.$;
  G.resolver = {
    mount(opts = {}) {
      const main = $("main");
      if (!main || document.body.classList.contains("solve")) return null;
      document.body.classList.add("solve");
      const icon = (n) => (G.icon ? G.icon(n) : "");

      /* ---------- Barra superior: sair, progresso, ajuda ---------- */
      const top = document.createElement("header");
      top.className = "sv-top";
      top.innerHTML =
        `<a class="sv-iconbtn sv-back" href="${G.href ? G.href(opts.back || "index.html") : opts.back || "index.html"}" aria-label="Sair da atividade e voltar ao mapa da trilha">${icon("x")}</a>` +
        `<ol class="sv-prog" id="sv-prog" aria-label="Progresso da atividade"></ol>` +
        `<button type="button" class="sv-iconbtn sv-help-open" id="sv-help-open" aria-haspopup="dialog" aria-label="Ajuda e opções">${icon("lightbulb")}</button>`;
      main.prepend(top);

      /* ---------- Rodapé de ação: retorno + botão principal ---------- */
      const dock = document.createElement("div");
      dock.className = "sv-dock";
      dock.id = "sv-dock";
      dock.innerHTML = `<div class="sv-fbslot" id="sv-fbslot"></div><div class="sv-act"><button type="button" class="sv-cta" id="sv-cta" disabled>Continuar</button></div>`;
      main.append(dock);
      const fb = $("#fb");
      if (fb) $("#sv-fbslot").append(fb);
      const cta = $("#sv-cta");
      let state = { kind: "next", enabled: false };
      cta.addEventListener("click", () => {
        if (cta.disabled) return;
        /* Quando o botão carrega um atributo de ação próprio (ex.: data-check), a delegação da
           página já trata o clique. */
        if ([...cta.attributes].some((a) => a.name.startsWith("data-") && a.name !== "data-kind")) return;
        if (opts.onAction) opts.onAction(state);
      });

      /* ---------- Folha de ajuda ---------- */
      const sheet = document.createElement("dialog");
      sheet.className = "sv-sheet";
      sheet.id = "sv-sheet";
      sheet.setAttribute("aria-labelledby", "sv-sheet-title");
      sheet.innerHTML =
        `<div class="sv-sheet-head"><h2 id="sv-sheet-title">Ajuda e opções</h2><button type="button" class="sv-iconbtn" data-sv-close aria-label="Fechar">${icon("x")}</button></div>` +
        `<div class="sv-sheet-body" id="sv-sheet-body"></div>`;
      document.body.append(sheet);
      const body = $("#sv-sheet-body");
      const section = (title, id) => {
        const s = document.createElement("section");
        s.className = "sv-sec";
        s.id = id;
        if (title) s.innerHTML = `<h3>${title}</h3>`;
        body.append(s);
        return s;
      };
      const move = (sel, into) => {
        const el = $(sel);
        if (el) into.append(el);
        return el;
      };
      /* Ordem pensada para quem abriu a ajuda: o que é, o que falta, outras etapas, opções. */
      const sAbout = section("Sobre este desafio", "sv-about");
      sAbout.insertAdjacentHTML("beforeend", `<div id="sv-concept"></div>`);
      move("#fase-banner", sAbout);
      move("#fase-notes", sAbout);
      const sSteps = section("Etapas", "sv-steps");
      const panel = $(".panel");
      if (panel) {
        const h4 = panel.querySelector(":scope > h4");
        if (h4) h4.remove();
        sSteps.append(panel);
      }
      /* O zoom (guardado em .tools pelo main.js) vai junto: botões sobre o tabuleiro cobririam
         casas. Pinça e roda do mouse continuam funcionando direto na figura. */
      const sView = section("Visualização", "sv-view");
      move(".tools", sView);
      const sMore = section("", "sv-more");
      sMore.innerHTML = `<button type="button" class="sv-more-btn" id="sv-more">${icon("dots-three")}<span>Tema, animações e outras páginas</span></button>`;

      /* <details> do conteúdo complementar: já aberto, a folha É a seção recolhida. */
      const openNotes = () => {
        const d = $("#fase-notes details");
        if (d) d.open = true;
      };
      openNotes();
      document.addEventListener("graphos:jornada", () => setTimeout(openNotes, 0));

      let last = null;
      const close = () => sheet.open && sheet.close();
      $("#sv-help-open").addEventListener("click", () => {
        if (!sheet.showModal) return sheet.setAttribute("open", "");
        last = document.activeElement;
        sheet.showModal();
      });
      sheet.addEventListener("click", (e) => {
        if (e.target === sheet || e.target.closest("[data-sv-close]")) close();
      });
      sheet.addEventListener("close", () => last && last.focus && last.focus());
      $("#sv-more").addEventListener("click", () => {
        close();
        const more = $("#more-open");
        if (more) more.click();
      });

      return {
        /* Segmentos: um por etapa. O estado nunca depende só da cor (texto para leitores de tela). */
        progress(steps) {
          const done = steps.filter((s) => s.state === "done").length;
          $("#sv-prog").setAttribute("aria-label", `Progresso da atividade: ${done} de ${steps.length} etapas concluídas`);
          $("#sv-prog").innerHTML = steps
            .map(
              (s) =>
                `<li class="sv-seg is-${s.state}${s.current ? " is-current" : ""}"${s.current ? ' aria-current="step"' : ""}><span class="sr-only">${s.label || ""}${
                  { done: " (concluída)", locked: " (bloqueada)", todo: "" }[s.state] || ""
                }${s.current ? " (etapa atual)" : ""}</span></li>`,
            )
            .join("");
        },
        /* Conceito da etapa na folha de ajuda (é leitura, não instrução de ação). */
        concept(html) {
          $("#sv-concept").innerHTML = html ? `<p class="sv-concept">${html}</p>` : "";
        },
        /* Botão principal: o texto acompanha o estado da atividade. */
        action(a) {
          state = a;
          cta.disabled = !a.enabled;
          cta.textContent = a.label;
          cta.dataset.kind = a.kind;
          [...cta.attributes].filter((x) => x.name.startsWith("data-") && x.name !== "data-kind").forEach((x) => cta.removeAttribute(x.name));
          Object.entries(a.attrs || {}).forEach(([k, v]) => cta.setAttribute(k, v));
          dock.dataset.kind = a.kind;
        },
        /* Cor do rodapé acompanha o retorno (ok, bad, info). */
        tone(kind) {
          dock.dataset.tone = kind || "";
        },
        close,
      };
    },
  };
})(window.Graphos);
