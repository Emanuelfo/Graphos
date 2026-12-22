/* Graphos / economia de GCoins: quando e quanto o estudante ganha. Os valores ficam em js/dados/economia.js.
   Não guarda estado nem saldo: só chama Graphos.carteira.creditar a partir do progresso REAL (jornada e ofensiva).
   Regras:
   1. Fase concluída: `fase` GCoins, só na primeira conclusão. Seção concluída: `secao`. Trilha completa: `mundo`.
      Marco de ofensiva: valor do marco, uma vez cada (vale a maior ofensiva já alcançada).
   2. Idempotência: cada recompensa tem uma chave fixa ("fase:1.1", "secao:fundamentos", "mundo:trilha", "ofensiva:7") e a
      carteira recusa a mesma chave duas vezes. Repetir fase, perder a ofensiva, recarregar a página, reiniciar o progresso
      da jornada ou rodar a conciliação várias vezes nunca gera moedas extras. A chave fica no extrato, não na jornada.
   3. Perder a ofensiva ou o progresso não retira moedas: este módulo só credita, nunca debita.
   4. Conciliação: toda concessão é DERIVADA do estado atual (fases feitas, seções feitas, maior ofensiva) e não do evento que a
      disparou. Assim, um evento perdido (página fechada, aba antiga) é compensado na próxima conciliação, e quem já tinha
      progresso antes da economia recebe o que lhe é devido uma única vez.
   5. Modo livre (?livre=1): nada é concedido.
   6. Sem compra de GCoins com dinheiro real: este é o único módulo que chama `creditar` (garantido por teste). */
(function (root) {
  const inteiro = (n) => Number.isSafeInteger(n) && n > 0;
  const valor = (n) => (inteiro(n) ? n : 0); /* valor inválido ou 0 = recompensa desativada */

  /* Aceita só valores inteiros positivos; qualquer outra coisa vira 0 (sem recompensa). */
  function normalizar(c) {
    const o = c && typeof c === "object" ? c : {};
    const marcos = [];
    if (o.ofensiva && typeof o.ofensiva === "object")
      Object.keys(o.ofensiva).forEach((k) => {
        const dias = Number(k), v = valor(o.ofensiva[k]);
        if (inteiro(dias) && v) marcos.push([dias, v]);
      });
    marcos.sort((a, b) => a[0] - b[0]);
    return { fase: valor(o.fase), secao: valor(o.secao), mundo: valor(o.mundo), marcos };
  }

  /* dep: { carteira, jornada, atividade, config } (módulos já criados). */
  function create(dep) {
    const cfg = normalizar(dep.config);
    const { carteira, jornada, atividade } = dep;

    function conceder(chave, v, motivo, feitos) {
      if (!v || carteira.temChave(chave)) return;
      const r = carteira.creditar({ valor: v, motivo, chave });
      if (r.ok) feitos.push({ chave, valor: v, motivo });
    }

    const api = {
      config: cfg,
      /* Missões e desafio: a chave garante o pagamento único. */
      premiar(chave, tipo, motivo) {
        const feitos = [];
        if (carteira.persistent && carteira.reload) carteira.reload();
        conceder(chave, valor((dep.config.missoes || {})[tipo]), motivo, feitos);
        return feitos;
      },
      /* Credita tudo o que o progresso atual já garante e ainda não foi pago. Devolve as concessões novas. */
      conciliar() {
        const feitos = [];
        if (jornada.isFree && jornada.isFree()) return feitos;
        /* Outra aba pode ter creditado antes: relê o extrato para não sobrescrevê-lo (só se ele é persistente). */
        if (carteira.persistent && carteira.reload) carteira.reload();
        jornada.WORLDS.forEach((w) => {
          w.fases.forEach((id) => {
            if (jornada.isDone(id)) conceder("fase:" + id, cfg.fase, "Fase concluída: " + jornada.phase(id).nome, feitos);
          });
          if (jornada.worldDone(w.id)) conceder("secao:" + w.id, cfg.secao, "Seção concluída: " + w.nome, feitos);
        });
        if (jornada.WORLDS.every((w) => jornada.worldDone(w.id))) conceder("mundo:trilha", cfg.mundo, "Trilha completa", feitos);
        const recorde = atividade.ofensiva().recorde;
        cfg.marcos.forEach(([dias, v]) => {
          if (recorde >= dias) conceder("ofensiva:" + dias, v, "Ofensiva de " + dias + " dias", feitos);
        });
        return feitos;
      },
    };
    return api;
  }

  /* ---------- Integração com o navegador ---------- */
  root.GraphosEconomia = { create, normalizar };
  const G = root.Graphos;
  const D = root.GraphosEconomiaDados;
  if (G && D && G.jornada && G.atividade && G.carteira && root.document) {
    const eco = (G.economia = create({ carteira: G.carteira, jornada: G.jornada, atividade: G.atividade, config: D.RECOMPENSAS }));
    const rodar = () => { try { eco.conciliar(); } catch (e) { /* a economia nunca deve quebrar a página */ } };
    /* Fases e seções: eventos do motor da jornada. Ofensiva: eventos da atividade (dia novo ou outra aba). */
    ["graphos:jornada", "graphos:atividade"].forEach((ev) => root.document.addEventListener(ev, rodar));
    rodar(); /* conciliação inicial: este script roda depois do motor da jornada e antes do DOMContentLoaded */
  }
})(typeof window !== "undefined" ? window : globalThis);
