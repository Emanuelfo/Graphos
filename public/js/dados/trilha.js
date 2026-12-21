/* Apresentação da trilha: só aparência e posição. O conteúdo (seções, fases, XP) vem de js/dados/jornada.js
   e o progresso de js/nucleo/jornada.js; nada daqui altera a estrutura pedagógica. */
window.Graphos = window.Graphos || {};

Graphos.apresentacaoTrilha = {
  /* medidas verticais (px) */
  espaco: 112, alturaBanner: 112, alturaPortal: 150, margemNo: 72, margemFim: 72,
  /* posição horizontal (%) dos vértices, repetida dentro de cada seção para formar o percurso sinuoso */
  xs: [50, 30, 68, 36, 74, 46, 24, 60, 78, 40],

  /* ícone e rótulo conforme a atividade que a fase abre (campo "page" das fases) */
  tipos: {
    licao:        { rotulo: "Lição guiada",              icone: "livro" },
    explorar:     { rotulo: "Explorar o grafo",          icone: "rede" },
    caminhos:     { rotulo: "Caminhos mínimos",          icone: "bandeira" },
    pecas:        { rotulo: "Peças como grafos",         icone: "tabuleiro" },
    redes:        { rotulo: "Redes do mundo",            icone: "comunidade" },
    troca:        { rotulo: "Troca de cavalos",          icone: "tabuleiro" },
    laboratorio:  { rotulo: "Hipóteses no laboratório",  icone: "lab" },
    combinatoria: { rotulo: "Combinatória do Xadrez 960", icone: "experimento" }
  },

  /* tratamento visual especial por seção (chave = id da seção) */
  destaque: {
    irregulares: {
      portal: {
        selo: "Etapa avançada da investigação",
        titulo: "Derivações irregulares",
        texto: "Aqui o tabuleiro deixa de ser completo: casas somem, saltos são bloqueados e as soluções mudam."
      },
      entrada: true,    /* primeiro vértice da seção ganha forma própria */
      fantasmas: true   /* casas removidas desenhadas ao lado do percurso */
    }
  }
};
