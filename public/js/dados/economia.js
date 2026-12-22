/* Graphos / dados da economia: ÚNICO lugar com os valores de recompensa em GCoins.
   SÓ DADOS: as regras de concessão vivem em js/nucleo/economia.js. Para rebalancear a economia, edite apenas este arquivo
   (valor 0 desativa uma recompensa).

   Correspondência com a trilha atual (js/dados/jornada.js tem dois níveis acima da fase):
   - fase     : cada fase concluída pela primeira vez.
   - secao    : cada Seção concluída (as 8 seções da trilha; o motor da jornada as chama de "mundo", evento `mundo`).
   - mundo    : a trilha completa, quando todas as seções estão concluídas (concedido uma única vez).
   - ofensiva : marco de dias seguidos (chave = dias). Vale a maior ofensiva já alcançada, e cada marco paga uma única vez.
   GCoins só se ganham estudando: não existe compra com dinheiro real nesta versão (COMPRA_COM_DINHEIRO_REAL = false). */
(function (root) {
  const RECOMPENSAS = Object.freeze({
    missoes: Object.freeze({ diaria: 3, semanal: 30, desafio: 10 }),
    fase: 10,
    secao: 30,
    mundo: 100,
    ofensiva: Object.freeze({ 3: 15, 7: 40, 14: 75, 30: 200, 60: 350, 100: 600, 365: 2000 }),
  });
  root.GraphosEconomiaDados = Object.freeze({ RECOMPENSAS, COMPRA_COM_DINHEIRO_REAL: false });
})(typeof window !== "undefined" ? window : globalThis);
