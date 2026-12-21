/* [ui] Retorno, rótulos e marcadores sobre o tabuleiro. Extraído de js/jogo.js (linhas 259-303) do site antigo, sem alteração. */
(function (G) {
  const J = G.jogo;
  /* Linha de retorno com papel de status: leitores de tela anunciam a mudança. */
  J.say = (el, kind, html) => {
    if (!el) return;
    el.className = `fb ${kind}`;
    el.innerHTML = html;
  };
  /* Estado de espera do retorno: o enunciado já está na área de tarefa, então o
     retorno não o repete; só diz onde o resultado vai aparecer. */
  J.idle = (el, html) => J.say(el, "idle", html || "O resultado da sua ação aparece aqui.");
  /* Números (ou textos curtos) no centro das casas, por cima do tabuleiro já desenhado. */
  J.labels = (svg, structure, map, cls = "") => {
    let h = "";
    G.elements(structure).forEach((e) => {
      if (!(e.id in map)) return;
      const [x, y] = G.board.center(e.r, e.c);
      h += `<text class="lbl ${cls}" x="${x}" y="${y + 6}" text-anchor="middle" pointer-events="none">${map[e.id]}</text>`;
    });
    svg.insertAdjacentHTML("beforeend", h);
  };
  /* Marcadores de casas-alvo no canto inferior direito de cada casa. */
  J.marks = (svg, structure, list) => {
    let h = "";
    list.forEach(({ id, kind, hit }) => {
      const [r, c] = J.rc(id),
        x = c * 50 + 40,
        y = r * 50 + 40;
      h += `<circle class="goal ${kind}${hit ? " hit" : ""}" cx="${x}" cy="${y}" r="5" pointer-events="none"/>`;
    });
    svg.insertAdjacentHTML("beforeend", h);
  };
  /* Resumo do progresso na barra de cabeçalho das atividades. */
  const fillMeta = () => {
    const el = document.getElementById("meta-count");
    if (!el || !G.jornada) return;
    if (G.jornada.isFree()) {
      el.textContent = "Modo livre · sem XP · não altera a trilha";
      return;
    }
    const r = G.jornada.summary();
    el.textContent = `XP ${r.xp} · ${r.done} de ${r.total} fases · salvo neste navegador`;
  };
  document.addEventListener("graphos:jornada", fillMeta);
  document.addEventListener("DOMContentLoaded", fillMeta);
  fillMeta();
})(window.Graphos);

