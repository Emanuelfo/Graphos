/* Graphos / jornada: motor único da Trilha de Aprendizagem gamificada.
   Concentra dados (mundos, fases, conquistas), regras (XP, desbloqueio, conclusão) e persistência.
   Nenhum outro arquivo decide XP, conclusão ou bloqueio: as páginas apenas informam EVIDÊNCIAS
   (eventos reais de aprendizagem) por G.jornada.evidence(id) e leem o resultado.

   REGRAS (documentadas aqui, aplicadas em create()):
   1. Uma fase só aceita evidências enquanto está DESBLOQUEADA e NÃO concluída. Evidências de fases
      bloqueadas são descartadas: nada "adianta" progresso.
   2. Uma fase é concluída quando TODAS as evidências de `needs` foram registradas (evidências são
      eventos verificados pela atividade: resposta conferida, caminho mínimo, análise calculada...).
   3. XP: cada fase concede `xp` UMA vez (primeira conclusão). Cada mundo concluído concede
      WORLD_BONUS UMA vez. Revisões (evidência numa fase já concluída) só incrementam o contador
      de revisões: nunca concedem XP. XP é sempre recalculado a partir das fases concluídas,
      nunca confiado ao valor salvo. XP registra o percurso; não mede capacidade matemática.
   4. Fase desbloqueada = todas as fases de `requires` concluídas.
   5. Conquistas são avaliadas automaticamente após cada mudança e não concedem XP.
   6. Modo livre (?livre=1 nas ferramentas): nenhuma evidência é registrada.
   Persistência: localStorage, chave graphos.jornada (neste navegador e neste dispositivo). */
(function (root) {
  const KEY = "graphos.jornada",
    LEGACY_KEY = "graphos.trilha",
    VERSION = 3;
  /* Dados (seções, fases, conquistas, tabelas de migração): js/dados/jornada.js, carregado antes deste arquivo. */
  const { WORLDS, PHASES, ACHIEVEMENTS, PAGES, BY_ID, WORLD_BY_ID, WORLD_BONUS, XP_MAX, LEGACY_WORLDS, SWAP, OLD_TO_NEW } = root.GraphosJornadaDados;

  /* ---------- Estado: validação ---------- */
  const blank = () => ({ v: VERSION, prog: {}, done: {}, bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false });
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
  /* Fase concluída é válida se o pré-requisito atual está concluído OU, só para progresso migrado de uma versão
     anterior (mig), se a fase que era a anterior na cadeia antiga (legacyRequires) está concluída. */
  const reqOk = (p, done, mig) =>
    p.requires.every((r) => done[r]) ||
    (mig && Array.isArray(p.legacyRequires) && p.legacyRequires.some((set) => set.every((r) => done[r])));
  /* Aceita só o que é coerente com o registro de fases; descarta o resto (dados antigos, inválidos ou adulterados). */
  function sanitize(raw) {
    const s = blank();
    if (!isObj(raw) || raw.v !== VERSION) return s;
    s.mig = raw.mig === true;
    const rd = isObj(raw.done) ? raw.done : {};
    /* Ponto fixo: a validade de uma fase pode depender de outra que vem depois na ordem do array (regra antiga). */
    for (let again = true; again; ) {
      again = false;
      for (const p of PHASES) {
        const d = rd[p.id];
        if (!s.done[p.id] && isObj(d) && reqOk(p, s.done, s.mig)) {
          s.done[p.id] = { at: Number.isFinite(d.at) ? d.at : 0, legacy: !!d.legacy };
          again = true;
        }
      }
    }
    const rp = isObj(raw.prog) ? raw.prog : {};
    for (const p of PHASES) {
      if (s.done[p.id] || !reqOk(p, s.done, s.mig) || !Array.isArray(rp[p.id])) continue;
      const have = rp[p.id].filter((e) => p.needs.includes(e));
      if (have.length) s.prog[p.id] = [...new Set(have)];
    }
    const rb = isObj(raw.bonus) ? raw.bonus : {};
    /* `keep`: bônus de seção ganho antes de uma reorganização. Mantém o XP já conquistado. */
    const rk = isObj(raw.keep) ? raw.keep : {};
    WORLDS.forEach((w) => {
      if (rb[w.id] !== true) return;
      if (w.fases.every((f) => s.done[f])) s.bonus[w.id] = true;
      else if (rk[w.id] === true) { s.bonus[w.id] = true; s.keep[w.id] = true; }
    });
    LEGACY_WORLDS.forEach((id) => { if (rb[id] === true && s.mig) s.bonus[id] = true; });
    const rr = isObj(raw.reviews) ? raw.reviews : {};
    for (const id of Object.keys(s.done)) {
      const n = rr[id];
      if (Number.isInteger(n) && n > 0) s.reviews[id] = Math.min(n, 9999);
    }
    const ra = isObj(raw.ach) ? raw.ach : {};
    ACHIEVEMENTS.forEach((a) => {
      if (Number.isFinite(ra[a.id])) s.ach[a.id] = ra[a.id];
    });
    s.legacy = raw.legacy === true;
    return s;
  }

  /* ---------- Migração do progresso salvo ----------
     v1 -> v2: as fases antigas 1.5 (peças) e 2.1 (distâncias) trocaram de lugar.
     v2 -> v3: a trilha foi expandida para 8 seções (~54 fases) e as 18 fases existentes foram reposicionadas.
     O conteúdo e as evidências de cada fase não mudaram: só o identificador (OLD_TO_NEW). Conclusão, evidências
     parciais, revisões e datas acompanham a fase. Conquistas, `legacy` e bônus de seção já ganhos são mantidos
     (os bônus antigos continuam contando no XP). Nada é apagado. */
  const remap = (o, map) => {
    if (!isObj(o)) return {};
    const out = {};
    for (const k of Object.keys(o)) out[map[k] || k] = o[k];
    return out;
  };
  function migrate(raw) {
    if (!isObj(raw)) return raw;
    if (raw.v === 1) {
      const keep = {};
      if (isObj(raw.bonus)) Object.keys(raw.bonus).forEach((w) => raw.bonus[w] === true && (keep[w] = true));
      raw = { ...raw, v: 2, done: remap(raw.done, SWAP), prog: remap(raw.prog, SWAP), reviews: remap(raw.reviews, SWAP), keep };
    }
    if (raw.v === 2) {
      /* Os bônus de seção da v2 (vila, labirinto…) ficam em `bonus` e passam a contar como bônus antigos. */
      raw = { ...raw, v: 3, mig: true, done: remap(raw.done, OLD_TO_NEW), prog: remap(raw.prog, OLD_TO_NEW), reviews: remap(raw.reviews, OLD_TO_NEW), keep: {} };
    }
    return raw;
  }

  /* ---------- Motor ---------- */
  /* io: { read(key) -> string|null, write(key, text) -> boolean, emit(detail), free: boolean, now(), activity() (opcional) } */
  function create(io) {
    let s = blank(),
      persistent = true;
    const now = () => (io.now ? io.now() : Date.now());
    const emit = (events) => io.emit && events.length && io.emit({ events });

    const api = {
      WORLDS, PHASES, ACHIEVEMENTS, PAGES, WORLD_BONUS, XP_MAX, KEY,
      phase: (id) => BY_ID[id] || null,
      world: (id) => WORLD_BY_ID[id] || null,
      isFree: () => !!io.free,
      get persistent() { return persistent; },
      /* Testa se o armazenamento aceita gravação (chave descartável, removida em seguida), para o
         aviso "Armazenamento indisponível" aparecer já na primeira tela e não só após uma gravação. */
      probeStorage() {
        try {
          persistent = !!io.write(KEY + ".sonda", "1");
          io.write(KEY + ".sonda", null);
        } catch (e) {
          persistent = false;
        }
        return persistent;
      },
      isDone: (id) => !!s.done[id],
      doneCount: () => Object.keys(s.done).length,
      worldDone: (w) => WORLD_BY_ID[w].fases.every((f) => s.done[f]),
      isUnlocked: (id) => !!BY_ID[id] && BY_ID[id].requires.every((r) => s.done[r]),
      status(id) {
        if (!BY_ID[id]) return null;
        return s.done[id] ? "done" : api.isUnlocked(id) ? "available" : "locked";
      },
      /* Fases ainda não concluídas que impedem o desbloqueio. */
      missing: (id) => (BY_ID[id] ? BY_ID[id].requires.filter((r) => !s.done[r]).map((r) => BY_ID[r]) : []),
      /* Fase recomendada: a primeira disponível na ordem da jornada. */
      next: () => PHASES.find((p) => api.status(p.id) === "available") || null,
      /* Quais evidências da fase já foram registradas. */
      have: (id) => (s.done[id] ? [...BY_ID[id].needs] : s.prog[id] || []),
      reviews: (id) => s.reviews[id] || 0,
      doneAt: (id) => (s.done[id] ? s.done[id].at : 0),
      isLegacy: (id) => !!(s.done[id] && s.done[id].legacy),
      xp: () =>
        Math.min(
          XP_MAX,
          PHASES.reduce((t, p) => t + (s.done[p.id] ? p.xp : 0), 0) +
            WORLDS.reduce((t, w) => t + (s.bonus[w.id] ? WORLD_BONUS : 0), 0) +
            LEGACY_WORLDS.reduce((t, id) => t + (s.bonus[id] ? WORLD_BONUS : 0), 0),
        ),
      achievements: () => ACHIEVEMENTS.map((a) => ({ ...a, got: !!s.ach[a.id], at: s.ach[a.id] || 0 })),
      summary() {
        const nx = api.next();
        return {
          xp: api.xp(), xpMax: XP_MAX, done: api.doneCount(), total: PHASES.length,
          pct: Math.round((api.doneCount() / PHASES.length) * 100),
          worldsDone: WORLDS.filter((w) => api.worldDone(w.id)).length,
          next: nx, world: nx ? WORLD_BY_ID[nx.world] : null,
          ach: ACHIEVEMENTS.filter((a) => s.ach[a.id]).length,
          achTotal: ACHIEVEMENTS.length,
        };
      },
      /* Fases abrigadas por uma página, na ordem. */
      pagePhases: (page) => (PAGES[page] || []).map((id) => BY_ID[id]),

      /* Registra uma evidência. Devolve a lista de eventos gerados. */
      evidence(id) {
        if (io.free) return [];
        const events = [];
        let changed = false;
        for (const p of PHASES) {
          if (!p.needs.includes(id)) continue;
          if (s.done[p.id]) {
            s.reviews[p.id] = (s.reviews[p.id] || 0) + 1;
            events.push({ type: "revisao", phase: p.id, xp: 0 });
            changed = true;
          } else if (api.isUnlocked(p.id)) {
            const have = new Set(s.prog[p.id] || []);
            if (!have.has(id)) {
              have.add(id);
              s.prog[p.id] = [...have];
              changed = true;
            }
            if (p.needs.every((n) => have.has(n))) {
              events.push(...complete(p));
            }
          }
          /* fase bloqueada: evidência descartada de propósito */
        }
        if (changed) {
          events.push(...awardAchievements());
          save();
          if (io.activity) io.activity(); /* dia de estudo para a ofensiva (js/nucleo/atividade.js) */
          emit(events);
        }
        return events;
      },
      reset() {
        s = blank();
        try { io.write(KEY, null); } catch (e) { /* ignore */ }
        emit([{ type: "reset" }]);
      },
      reload() {
        load();
        emit([{ type: "reload" }]);
      },
      /* Para testes e depuração. */
      _state: () => s,
    };

    function complete(p, silent) {
      const out = [];
      delete s.prog[p.id];
      s.done[p.id] = { at: now(), legacy: !!silent };
      out.push({ type: "fase", phase: p.id, xp: p.xp, silent: !!silent });
      const w = WORLD_BY_ID[p.world];
      if (api.worldDone(w.id) && !s.bonus[w.id]) {
        s.bonus[w.id] = true;
        out.push({ type: "mundo", world: w.id, xp: WORLD_BONUS, silent: !!silent });
      }
      return out;
    }
    function awardAchievements(silent) {
      const out = [];
      for (const a of ACHIEVEMENTS)
        if (!s.ach[a.id] && a.test(api)) {
          s.ach[a.id] = now();
          out.push({ type: "conquista", id: a.id, nome: a.nome, silent: !!silent });
        }
      return out;
    }
    function save() {
      try {
        persistent = !!io.write(KEY, JSON.stringify(s));
      } catch (e) {
        persistent = false;
      }
    }
    /* Progresso da versão anterior (graphos.trilha): reconhece só o que corresponde a evidências atuais. */
    function migrateLegacy() {
      let old;
      try { old = JSON.parse(io.read(LEGACY_KEY)); } catch (e) { return; }
      if (!isObj(old)) return;
      const have = new Set();
      if (isObj(old.metas)) Object.keys(old.metas).forEach((k) => old.metas[k] === true && have.add(`meta:${k}`));
      const ed = isObj(old.explorar) && Array.isArray(old.explorar.done) ? old.explorar.done : [];
      ed.forEach((d, i) => d === true && have.add(`explorar:${i}`));
      let any = false;
      for (const p of PHASES)
        if (api.isUnlocked(p.id) && p.needs.every((n) => have.has(n))) {
          complete(p, true);
          any = true;
        }
      if (any) {
        s.legacy = true;
        awardAchievements(true);
        save();
      }
    }
    /* Cópia do progresso exatamente como foi lido, gravada uma única vez (nunca sobrescrita), para poder voltar atrás. */
    function copiaDeSeguranca(texto) {
      try { const bk = KEY + ".copia"; if (io.read(bk) === null) io.write(bk, texto); } catch (e) { /* ignore */ }
    }
    function load() {
      let raw = null;
      try {
        const t = io.read(KEY);
        if (t) copiaDeSeguranca(t);
        raw = t ? JSON.parse(t) : null;
      } catch (e) {
        raw = null;
      }
      const had = raw !== null;
      const antigo = isObj(raw) && (raw.v === 1 || raw.v === 2);
      s = sanitize(migrate(raw));
      if (antigo) {
        /* Cópia do progresso original (uma vez), para poder voltar atrás, e regravação no formato atual. */
        try { const bk = KEY + ".v" + raw.v; if (io.read(bk) === null) io.write(bk, JSON.stringify(raw)); } catch (e) { /* ignore */ }
        save();
      }
      if (!had) migrateLegacy();
      else {
        /* Conquistas sempre coerentes com as fases concluídas (sem anúncios). */
        const before = Object.keys(s.ach).length;
        awardAchievements(true);
        if (Object.keys(s.ach).length !== before) save();
      }
    }
    load();
    return api;
  }

  /* ---------- Integração com o navegador ---------- */
  const out = { WORLDS, PHASES, ACHIEVEMENTS, PAGES, create, sanitize, migrate, WORLD_BONUS, XP_MAX };
  root.GraphosJornada = out;
  const G = root.Graphos;
  if (G && typeof localStorage !== "undefined") {
    let free = false;
    try {
      free = new URLSearchParams(root.location ? root.location.search : "").get("livre") === "1";
    } catch (e) { /* ignore */ }
    const doc = root.document;
    G.jornada = create({
      free,
      activity: () => { try { if (G.atividade) G.atividade.registrar(); } catch (e) { /* ignore */ } },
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
        const ev = new Event("graphos:jornada");
        ev.detail = detail;
        doc.dispatchEvent(ev);
      },
    });
    G.jornada.probeStorage();
    /* Mensagem curta para cada evento de recompensa. */
    G.jornada.say = (events) =>
      events
        .filter((e) => !e.silent)
        .map((e) => {
          if (e.type === "fase") return `Fase concluída: ${BY_ID[e.phase].nome} · +${e.xp} XP`;
          if (e.type === "mundo") return `Mundo concluído: ${WORLD_BY_ID[e.world].nome} · +${e.xp} XP`;
          if (e.type === "conquista") return `Conquista: ${e.nome}`;
          if (e.type === "revisao") return "Revisão registrada. Fases já concluídas não geram XP novamente.";
          return "";
        })
        .filter(Boolean);
    if (doc && doc.addEventListener)
      doc.addEventListener("graphos:jornada", (e) => {
        const ev = (e.detail && e.detail.events) || [];
        const fresh = ev.filter((x) => x.type === "fase" || x.type === "mundo" || x.type === "conquista");
        const msg = G.jornada.say(fresh.length ? fresh : []);
        if (msg.length && G.toast) G.toast(msg.join(" · "));
      });
    if (root.addEventListener)
      root.addEventListener("storage", (e) => {
        if (e.key === KEY || e.key === null) G.jornada.reload();
      });
  }
})(typeof window !== "undefined" ? window : globalThis);
