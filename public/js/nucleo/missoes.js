/* Missões e desafio diário. Para migrar ao backend, troque `io` (persistência), `relogio` (data) e `premiar`.
   Sem data confirmada pelo servidor, nada é registrado nem pago. Dia e semana (de segunda) no fuso de Brasília. */
(function (root) {
  const KEY = "graphos.missoes", DIA = 86400000, D = root.GraphosMissoesDados;
  const numero = (ms) => Math.floor((ms - 3 * 3600000) / DIA);
  const chave = (n) => new Date(n * DIA).toISOString().slice(0, 10);
  const deChave = (k) => Math.round(Date.parse(k + "T00:00:00Z") / DIA);
  const semana = (n) => Math.floor((n + 3) / 7), segunda = (s) => s * 7 - 3;
  const mod = (a, b) => ((a % b) + b) % b;

  function desafio(k) {
    const n = deChave(k) - deChave(D.inicio);
    if (!(n >= 0)) return null;
    const i = mod(n, 30), [tipo, categoria, nivel, pergunta] = D.tipos[i % 6], [linhas, colunas, furos] = D.tabuleiros[i % 5];
    const V = [...Array(linhas * colunas).keys()].filter((v) => !furos.includes(v));
    const viz = (a) => V.filter((b) => {
      const dl = Math.abs(((a / colunas) | 0) - ((b / colunas) | 0)), dc = Math.abs((a % colunas) - (b % colunas));
      return dl * dc === 2;
    });
    const dist = (o) => {
      const d = { [o]: 0 }, fila = [o];
      for (const a of fila) for (const b of viz(a)) if (!(b in d)) { d[b] = d[a] + 1; fila.push(b); }
      return d;
    };
    const arestas = V.reduce((t, v) => t + viz(v).length, 0) / 2;
    const vistos = new Set();
    let partes = 0;
    V.forEach((v) => { if (!vistos.has(v)) { partes++; Object.keys(dist(v)).forEach((x) => vistos.add(+x)); } });
    const A = tipo === "grau" ? V.reduce((m, v) => (viz(v).length > viz(m).length ? v : m), V[0]) : V[0];
    const d = dist(A), B = tipo === "minimo" ? +Object.keys(d).reduce((m, v) => (d[v] > d[m] ? v : m), String(A)) : null;
    const resposta = { arestas, grau: viz(A).length, minimo: d[B], partes, ciclos: arestas - V.length + partes, dois: Object.values(d).filter((x) => x === 2).length }[tipo];
    return { data: k, numero: n + 1, categoria, nivel, pergunta, linhas, colunas, casas: V, A: ["grau", "minimo", "dois"].includes(tipo) ? A : null, B, resposta };
  }

  const diarias = (n) => D.diarias.filter((_, i) => i !== mod(n, 4));
  const semanal = (s) => D.semanais[mod(s, D.semanais.length)];

  /* dep: { io: {read, write}, relogio: () => ms | null, premiar(chave, tipo, motivo) } */
  function create(dep) {
    const ler = () => {
      try { const s = JSON.parse(dep.io.read(KEY)); if (s && s.v === 1 && s.dias && s.des) return s; } catch (e) { /* vazio */ }
      return { v: 1, dias: {}, des: {} };
    };
    const gravar = (s) => { try { dep.io.write(KEY, JSON.stringify(s)); } catch (e) { /* sem armazenamento */ } };
    const hoje = () => { const t = dep.relogio(); return t == null ? null : numero(t); };
    const dia = (s, n) => s.dias[chave(n)] || (s.dias[chave(n)] = { f: [], ok: false, pr: false });
    const estudou = (d) => !!d && (d.f.length > 0 || d.ok || d.pr);

    function progressoDia(s, n, id) {
      const d = s.dias[chave(n)];
      if (!d) return 0;
      return { estudo: estudou(d) ? 1 : 0, atividades: d.f.length, desafio: d.ok ? 1 : 0, pratica: d.pr ? 1 : 0 }[id];
    }
    function progressoSemana(s, w, id) {
      const ds = [0, 1, 2, 3, 4, 5, 6].map((i) => s.dias[chave(segunda(w) + i)]).filter(Boolean);
      if (id === "dias") return ds.filter(estudou).length;
      return id === "desafios" ? ds.filter((d) => d.ok).length : ds.reduce((t, d) => t + d.f.length, 0);
    }
    /* Cada objetivo tem chave própria: a mesma atividade conta para vários, e cada um paga uma vez. */
    function pagar(s, n) {
      diarias(n).forEach((m) => { if (progressoDia(s, n, m.id) >= m.meta) dep.premiar("missao:d:" + chave(n) + ":" + m.id, "diaria", "Missão diária: " + m.nome); });
      const w = semanal(semana(n));
      if (progressoSemana(s, semana(n), w.id) >= w.meta) dep.premiar("missao:s:" + chave(segunda(semana(n))), "semanal", "Missão semanal: " + w.nome);
    }

    return {
      KEY, hoje, estado: ler, progressoDia, progressoSemana,
      /* momento opcional: instante (ms confiável) em que a fase aconteceu. */
      fase(id, momento) {
        const n = momento == null ? hoje() : numero(momento);
        if (n == null) return false;
        const s = ler(), d = dia(s, n);
        if (!d.f.includes(id)) d.f.push(id);
        gravar(s); pagar(s, n);
        return true;
      },
      responder(k, valor) {
        const x = desafio(k), n = hoje();
        if (!x || (n != null && deChave(k) > n)) return { certo: false, erro: "indisponivel" };
        const certo = String(valor).trim() !== "" && Number(valor) === x.resposta;
        if (n == null) return { certo, semData: true };
        const s = ler(), h = s.des[k] || (s.des[k] = { t: 0, ok: null }), noDia = deChave(k) === n;
        h.t++;
        if (certo) {
          const d = dia(s, n);
          if (noDia) d.ok = true; else d.pr = true;
          h.ok = h.ok || (noDia ? "dia" : "pratica");
        }
        gravar(s);
        if (certo) {
          if (noDia) dep.premiar("desafio:" + k, "desafio", "Desafio diário nº " + x.numero);
          pagar(s, n);
        }
        return { certo, noDia };
      }
    };
  }

  const api = (root.GraphosMissoes = { create, desafio, diarias, semanal, numero, chave, deChave, semana, segunda, KEY });
  const G = root.Graphos;
  if (!G || !root.document || !G.carteira) return;

  /* Relógio: cabeçalho Date do servidor (+ Age de cache), avançado pelo relógio monotônico. */
  let base = null;
  const relogio = () => (base == null ? null : base + root.performance.now());
  function sincronizar() {
    if (!root.fetch) return Promise.resolve(false);
    return root.fetch(root.location.pathname + "?hora=" + Math.random(), { method: "HEAD", cache: "no-store" })
      .then((r) => {
        const t = Date.parse(r.headers.get("date"));
        if (!r.ok || !t) return false;
        base = t + (Number(r.headers.get("age")) || 0) * 1000 - root.performance.now();
        return true;
      })
      .catch(() => false);
  }
  const m = (G.missoes = create({
    io: { read: (k) => root.localStorage.getItem(k), write: (k, v) => root.localStorage.setItem(k, v) },
    relogio,
    premiar: (k, tipo, motivo) => { if (G.economia) G.economia.premiar(k, tipo, motivo); }
  }));
  m.relogio = relogio;
  m.sincronizar = sincronizar;
  m.pronto = sincronizar();
  root.document.addEventListener("graphos:jornada", (e) => {
    const fases = ((e.detail && e.detail.events) || []).filter((x) => (x.type === "fase" || x.type === "revisao") && !x.silent);
    if (!fases.length) return;
    const quando = root.performance.now();
    m.pronto.then(() => { if (base != null) fases.forEach((x) => m.fase(x.phase, base + quando)); });
  });
  root.document.addEventListener("visibilitychange", () => { if (!root.document.hidden) m.pronto = sincronizar(); });
})(typeof window !== "undefined" ? window : globalThis);
