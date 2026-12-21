/* Graphos / atividade: dias de estudo e ofensiva (dias seguidos).
   Regras:
   1. Um "dia de estudo" é um dia do calendário local em que o estudante registrou progresso real numa atividade
      da trilha (o motor da jornada chama `registrar()` a cada evidência; no modo livre nada é registrado).
   2. O histórico também inclui os dias em que fases foram concluídas (graphos.jornada, campo `done[id].at`),
      para que quem já estudava antes deste módulo não comece do zero. Fases migradas da versão antiga
      (`legacy`) não entram: a data delas é a da migração, não a do estudo.
   3. Ofensiva = dias seguidos até hoje. Se hoje ainda não teve estudo mas ontem teve, a ofensiva continua viva
      ("em risco"); com um dia inteiro sem estudo, volta a zero. O recorde nunca diminui por falta de estudo.
   4. Nada aqui é calculado a partir de valores salvos além da lista de dias: ofensiva e recorde são sempre recalculados.
   Persistência: localStorage, chave graphos.atividade (neste navegador e neste dispositivo, como a jornada). */
(function (root) {
  const KEY = "graphos.atividade",
    JORNADA_KEY = "graphos.jornada",
    VERSION = 1,
    MAX_DIAS = 5000;
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

  /* ---------- Datas (calendário local, sem fuso: "AAAA-MM-DD") ---------- */
  const p2 = (n) => String(n).padStart(2, "0");
  const chave = (ts) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  };
  const RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  /* Meio-dia evita erros de horário de verão ao somar dias. */
  const data = (k) => {
    const m = RE.exec(k);
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null;
  };
  const somar = (k, n) => {
    const d = data(k);
    d.setDate(d.getDate() + n);
    return chave(d.getTime());
  };
  const valida = (k) => {
    const d = typeof k === "string" ? data(k) : null;
    return !!d && chave(d.getTime()) === k;
  };

  /* ---------- Cálculo puro (testável sem navegador) ---------- */
  /* dias: Set de chaves; hoje: chave. Devolve { atual, hoje, emRisco, recorde, total }. */
  function calcular(dias, hoje) {
    const tem = (k) => dias.has(k);
    const doHoje = tem(hoje);
    let atual = 0;
    let k = doHoje ? hoje : somar(hoje, -1);
    while (tem(k)) {
      atual++;
      k = somar(k, -1);
    }
    let recorde = 0,
      seq = 0,
      ant = null;
    [...dias].sort().forEach((d) => {
      seq = ant && somar(ant, 1) === d ? seq + 1 : 1;
      recorde = Math.max(recorde, seq);
      ant = d;
    });
    return { atual, hoje: doHoje, emRisco: atual > 0 && !doHoje, recorde, total: dias.size };
  }

  /* Lê dias de fases concluídas do progresso salvo (ignora legado e datas inválidas). */
  function diasDaJornada(texto) {
    const out = new Set();
    let raw;
    try { raw = JSON.parse(texto); } catch (e) { return out; }
    if (!isObj(raw) || !isObj(raw.done)) return out;
    Object.values(raw.done).forEach((d) => {
      if (isObj(d) && !d.legacy && Number.isFinite(d.at) && d.at > 86400000 && d.at < 8.64e15) out.add(chave(d.at));
    });
    return out;
  }

  /* ---------- Motor ---------- */
  /* io: { read(key), write(key, text) -> boolean, emit(detail), now() } */
  function create(io) {
    const now = () => (io.now ? io.now() : Date.now());
    let salvos = new Set();
    let persistent = true;

    function load() {
      salvos = new Set();
      let raw = null;
      try { raw = JSON.parse(io.read(KEY)); } catch (e) { raw = null; }
      if (isObj(raw) && raw.v === VERSION && Array.isArray(raw.dias))
        raw.dias.filter(valida).slice(-MAX_DIAS).forEach((k) => salvos.add(k));
    }
    function save() {
      try { persistent = !!io.write(KEY, JSON.stringify({ v: VERSION, dias: [...salvos].sort() })); } catch (e) { persistent = false; }
    }

    const api = {
      KEY,
      get persistent() { return persistent; },
      hoje: () => chave(now()),
      /* Todos os dias de estudo conhecidos: registrados + fases concluídas. */
      dias() {
        let t = null;
        try { t = io.read(JORNADA_KEY); } catch (e) { /* armazenamento indisponível: só os dias já carregados */ }
        const todos = new Set(salvos);
        if (t) diasDaJornada(t).forEach((k) => todos.add(k));
        return todos;
      },
      estudou: (k) => api.dias().has(k),
      ofensiva: () => calcular(api.dias(), api.hoje()),
      /* Registra estudo hoje. Devolve true se o dia era novo. */
      registrar() {
        const k = api.hoje();
        if (salvos.has(k)) return false;
        salvos.add(k);
        save();
        io.emit && io.emit({ type: "dia", dia: k });
        return true;
      },
      /* Calendário de um mês (mes 0-11): [{ dia, chave, estudou, hoje, futuro } | null] com vazios no início, semana começando no domingo. */
      mes(ano, mes) {
        const dias = api.dias(), hoje = api.hoje();
        const out = [];
        const primeiro = new Date(ano, mes, 1, 12);
        for (let i = 0; i < primeiro.getDay(); i++) out.push(null);
        const n = new Date(ano, mes + 1, 0).getDate();
        for (let d = 1; d <= n; d++) {
          const k = `${ano}-${p2(mes + 1)}-${p2(d)}`;
          out.push({ dia: d, chave: k, estudou: dias.has(k), hoje: k === hoje, futuro: k > hoje });
        }
        return out;
      },
      reload() { load(); io.emit && io.emit({ type: "reload" }); },
      reset() {
        salvos = new Set();
        try { io.write(KEY, null); } catch (e) { /* ignore */ }
        io.emit && io.emit({ type: "reset" });
      },
      _salvos: () => [...salvos],
    };
    load();
    return api;
  }

  /* ---------- Integração com o navegador ---------- */
  const out = { create, calcular, chave, somar, diasDaJornada, KEY };
  root.GraphosAtividade = out;
  const G = root.Graphos = root.Graphos || {};
  if (typeof localStorage !== "undefined") {
    const doc = root.document;
    G.atividade = create({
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
        const ev = new Event("graphos:atividade");
        ev.detail = detail;
        doc.dispatchEvent(ev);
      },
    });
    if (root.addEventListener)
      root.addEventListener("storage", (e) => {
        if (e.key === KEY || e.key === null) G.atividade.reload();
      });
  }
})(typeof window !== "undefined" ? window : globalThis);
