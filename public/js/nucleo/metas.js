/* [nucleo] Extraído de js/jogo.js (linhas 197-258): metas da trilha e ponte com o motor da jornada. */
(function (G) {
  const J = G.jogo;
  /* ---------- Progresso (localStorage, chave própria) ---------- */
  const KEY = "graphos.trilha";
  J.store = {
    read() {
      try {
        return JSON.parse(localStorage.getItem(KEY)) || {};
      } catch (e) {
        return {};
      }
    },
    write(o) {
      try {
        localStorage.setItem(KEY, JSON.stringify(o));
      } catch (e) {
        /* armazenamento indisponível */
      }
    },
    get(k, d) {
      const o = J.store.read();
      return k in o ? o[k] : d;
    },
    set(k, v) {
      const o = J.store.read();
      o[k] = v;
      J.store.write(o);
    },
  };
  /* Metas valorizam estratégia e justificativa, nunca velocidade. */
  J.METAS = [
    ["conceitos", "Percorreu os cinco conceitos de grafos"],
    ["minimo", "Encontrou um caminho de comprimento mínimo"],
    ["sem-caminho", "Investigou um destino inalcançável"],
    ["troca", "Resolveu a troca de cavalos"],
    ["troca-minimo", "Igualou o mínimo da troca"],
    ["analise", "Comparou o limite inferior com o mínimo exato"],
    ["irregular", "Investigou um tabuleiro irregular"],
    ["hipotese", "Testou uma hipótese no laboratório"],
    ["acerto", "Acertou uma previsão antes de testar"],
    ["contagem", "Conferiu uma contagem por enumeração"],
  ];
  J.metaCount = () => {
    const m = J.store.get("metas", {});
    return J.METAS.filter(([id]) => m[id]).length;
  };
  /* Registra uma meta; devolve true só na primeira vez. A evidência correspondente vai ao motor
     da jornada (G.jornada), que decide XP, conclusão e desbloqueio. No modo livre nada é registrado. */
  J.meta = (id) => {
    const found = J.METAS.find(([k]) => k === id);
    if (!found) return false;
    if (G.jornada) {
      if (G.jornada.isFree()) return false;
      G.jornada.evidence(`meta:${id}`);
    }
    const m = J.store.get("metas", {});
    if (m[id]) return false;
    m[id] = true;
    J.store.set("metas", m);
    document.dispatchEvent(new Event("graphos:meta"));
    return true;
  };

  /* ---------- Interface compartilhada ---------- */
})(window.Graphos);
