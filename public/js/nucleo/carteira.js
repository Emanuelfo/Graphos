/* Graphos / carteira de GCoins.
   Regras:
   1. O saldo NÃO é um número salvo: é sempre a soma do extrato (créditos menos débitos). Um valor adulterado
      ou corrompido no armazenamento não cria moedas; o que não for coerente é descartado ao carregar.
   2. Toda alteração é uma transação com valor inteiro positivo, data e motivo. Nunca há saldo negativo:
      um débito maior que o saldo é recusado.
   3. `chave` torna um crédito idempotente: a mesma chave (por exemplo "fase:1.2") só rende uma vez.
   4. Este módulo só guarda e calcula o saldo. QUANDO e QUANTO o estudante ganha está em js/nucleo/economia.js (valores em
      js/dados/economia.js), único chamador de `creditar`. A loja ainda não existe: `debitar` não tem chamadores.
   Persistência: localStorage, chave graphos.carteira (neste navegador e neste dispositivo, como a jornada).
   Quando houver contas, o extrato deve passar a vir do servidor (ver docs/arquitetura.md). */
(function (root) {
  const KEY = "graphos.carteira",
    VERSION = 1,
    MAX_TX = 2000,
    DOBRAR = 1000;
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
  const inteiro = (n) => Number.isSafeInteger(n) && n > 0;
  const texto = (t, max) => (typeof t === "string" ? t.trim().slice(0, max) : "");

  /* Aceita só transações coerentes e recalcula em ordem: débito que deixaria o saldo negativo é descartado. */
  function sanitize(raw) {
    const s = { v: VERSION, tx: [] };
    if (!isObj(raw) || raw.v !== VERSION || !Array.isArray(raw.tx)) return s;
    const vistos = new Set();
    let saldo = 0;
    raw.tx
      .map((x, i) => ({ x, i }))
      .filter(({ x }) => isObj(x) && (x.tipo === "credito" || x.tipo === "debito") && inteiro(x.valor) && Number.isFinite(x.t) && x.t > 0)
      .sort((a, b) => a.x.t - b.x.t || a.i - b.i)
      .forEach(({ x }) => {
        const k = texto(x.chave, 80);
        if (k && vistos.has(k)) return;
        const delta = x.tipo === "credito" ? x.valor : -x.valor;
        if (saldo + delta < 0 || saldo + delta > Number.MAX_SAFE_INTEGER) return;
        saldo += delta;
        if (k) vistos.add(k);
        s.tx.push({ t: x.t, tipo: x.tipo, valor: x.valor, motivo: texto(x.motivo, 80), ...(k ? { chave: k } : {}) });
      });
    return s;
  }

  /* Agrupa as transações mais antigas num único crédito "Saldo anterior" para o extrato não crescer sem limite. */
  function compactar(tx) {
    if (tx.length <= MAX_TX) return tx;
    const velhas = tx.slice(0, DOBRAR),
      resto = tx.slice(DOBRAR);
    const soma = velhas.reduce((t, x) => t + (x.tipo === "credito" ? x.valor : -x.valor), 0);
    return soma > 0 ? [{ t: velhas[velhas.length - 1].t, tipo: "credito", valor: soma, motivo: "Saldo anterior" }, ...resto] : resto;
  }

  /* io: { read(key), write(key, text) -> boolean, emit(detail), now() } */
  function create(io) {
    const now = () => (io.now ? io.now() : Date.now());
    let s = { v: VERSION, tx: [] };
    let persistent = true;

    const saldo = () => s.tx.reduce((t, x) => t + (x.tipo === "credito" ? x.valor : -x.valor), 0);
    function load() {
      let raw = null;
      try { raw = JSON.parse(io.read(KEY)); } catch (e) { raw = null; }
      s = sanitize(raw);
    }
    function save() {
      try { persistent = !!io.write(KEY, JSON.stringify(s)); } catch (e) { persistent = false; }
    }
    function lancar(tipo, o) {
      const valor = o && o.valor, motivo = texto(o && o.motivo, 80), k = texto(o && o.chave, 80);
      if (!inteiro(valor)) return { ok: false, erro: "valor-invalido" };
      if (!motivo) return { ok: false, erro: "motivo-obrigatorio" };
      if (k && s.tx.some((x) => x.chave === k)) return { ok: false, erro: "duplicado" };
      if (tipo === "debito" && valor > saldo()) return { ok: false, erro: "saldo-insuficiente" };
      if (tipo === "credito" && saldo() + valor > Number.MAX_SAFE_INTEGER) return { ok: false, erro: "valor-invalido" };
      const tx = { t: now(), tipo, valor, motivo, ...(k ? { chave: k } : {}) };
      s.tx = compactar([...s.tx, tx]);
      save();
      io.emit && io.emit({ type: tipo, valor, saldo: saldo() });
      return { ok: true, tx, saldo: saldo() };
    }

    const api = {
      KEY,
      get persistent() { return persistent; },
      saldo,
      /* Extrato do mais recente para o mais antigo. */
      historico: (limite) => [...s.tx].reverse().slice(0, limite || s.tx.length),
      temChave: (k) => s.tx.some((x) => x.chave === k),
      creditar: (o) => lancar("credito", o),
      debitar: (o) => lancar("debito", o),
      reload() { load(); io.emit && io.emit({ type: "reload" }); },
      reset() {
        s = { v: VERSION, tx: [] };
        try { io.write(KEY, null); } catch (e) { /* ignore */ }
        io.emit && io.emit({ type: "reset" });
      },
    };
    load();
    return api;
  }

  /* ---------- Integração com o navegador ---------- */
  const out = { create, sanitize, KEY };
  root.GraphosCarteira = out;
  const G = root.Graphos = root.Graphos || {};
  if (typeof localStorage !== "undefined") {
    const doc = root.document;
    G.carteira = create({
      read: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
      write: (k, v) => {
        try {
          if (v === null) localStorage.removeItem(k);
          else localStorage.setItem(k, v);
          return true;
        } catch (e) { return false; }
      },
      emit(detail) {
        if (!doc || !doc.dispatchEvent) return;
        const ev = new Event("graphos:carteira");
        ev.detail = detail;
        doc.dispatchEvent(ev);
      },
    });
    if (root.addEventListener)
      root.addEventListener("storage", (e) => {
        if (e.key === KEY || e.key === null) G.carteira.reload();
      });
  }
})(typeof window !== "undefined" ? window : globalThis);
