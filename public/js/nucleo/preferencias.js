/* Graphos / preferências do estudante (Configurações). Hoje existe uma: reduzir animações.
   Persistência: localStorage, chave graphos.config (neste navegador e neste dispositivo, como o resto).
   Aplicada ao abrir cada página (atributo data-motion="reduce" no <html>, que o CSS já trata);
   sem preferência salva vale a configuração do sistema (prefers-reduced-motion). */
(function (root) {
  const KEY = "graphos.config";
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

  /* io: { read(key), write(key, text) -> boolean } */
  function create(io) {
    let s = { v: 1, reduzirAnimacoes: false };
    function load() {
      let raw = null;
      try { raw = JSON.parse(io.read(KEY)); } catch (e) { raw = null; }
      s = { v: 1, reduzirAnimacoes: !!(isObj(raw) && raw.v === 1 && raw.reduzirAnimacoes === true) };
    }
    load();
    return {
      KEY,
      reduzirAnimacoes: () => s.reduzirAnimacoes,
      definir(nome, valor) {
        if (nome !== "reduzirAnimacoes" || typeof valor !== "boolean") return false;
        s.reduzirAnimacoes = valor;
        try { return !!io.write(KEY, JSON.stringify(s)); } catch (e) { return false; }
      },
      reload: load,
    };
  }

  root.GraphosPreferencias = { create, KEY };
  const G = (root.Graphos = root.Graphos || {});
  if (typeof localStorage !== "undefined") {
    const pref = (G.preferencias = create({
      read: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
      write: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    }));
    const aplicar = () => {
      const el = root.document && root.document.documentElement;
      if (!el) return;
      if (pref.reduzirAnimacoes()) el.setAttribute("data-motion", "reduce");
      else el.removeAttribute("data-motion");
    };
    G.preferencias.aplicar = aplicar;
    aplicar();
    if (root.addEventListener)
      root.addEventListener("storage", (e) => {
        if (e.key === KEY || e.key === null) { pref.reload(); aplicar(); }
      });
  }
})(typeof window !== "undefined" ? window : globalThis);
