/* Conteúdo do Laboratório e do Meu Espaço. Novos módulos entram só aqui (+ uma página em paginas/). */
window.Graphos = window.Graphos || {};

Graphos.modulos = [
  {
    id: "explorador", arquivo: "explorador-grafos.html", icone: "rede",
    titulo: "Explorador de Grafos",
    resumo: "Crie, edite e manipule grafos e veja suas propriedades matemáticas.",
    ferramentas: [{ nome: "Explorar o tabuleiro como grafo", href: "fases/explorar.html?livre=1" }],
    capacidades: ["Adicionar vértices e arestas", "Editar e manipular o grafo", "Visualizar suas propriedades matemáticas"]
  },
  {
    id: "xadrez", arquivo: "laboratorio-xadrez.html", icone: "tabuleiro",
    titulo: "Laboratório de Xadrez",
    resumo: "Explore os movimentos das peças, em especial o cavalo, e represente-os como grafos.",
    ferramentas: [{ nome: "Troca de cavalos", href: "fases/troca.html?livre=1" }, { nome: "Caminhos mínimos do cavalo", href: "fases/caminhos.html?livre=1" }, { nome: "Combinatória do Xadrez 960", href: "fases/combinatoria.html?livre=1" }],
    capacidades: ["Explorar os movimentos das peças, principalmente o cavalo", "Resolver problemas matemáticos no tabuleiro", "Ver os movimentos representados por grafos"]
  },
  {
    id: "simulador", arquivo: "simulador-algoritmos.html", icone: "simulador",
    titulo: "Simulador de Algoritmos",
    resumo: "Acompanhe algoritmos de grafos funcionando, passo a passo.",
    ferramentas: [{ nome: "Peças como grafos", href: "fases/pecas.html?livre=1" }, { nome: "As redes do mundo", href: "fases/redes.html?livre=1" }],
    capacidades: ["Visualizar BFS e DFS", "Acompanhar caminhos mínimos", "Observar a conectividade do grafo"]
  },
  {
    id: "experimentos", arquivo: "experimentos.html", icone: "experimento",
    titulo: "Experimentos",
    resumo: "Altere parâmetros, compare resultados e registre suas conclusões.",
    ferramentas: [{ nome: "Hipóteses sobre tabuleiros", href: "fases/laboratorio.html?livre=1" }],
    capacidades: ["Modificar parâmetros da atividade", "Observar e comparar resultados", "Registrar conclusões"]
  },
  {
    id: "comunidade", arquivo: "criacoes-comunidade.html", icone: "comunidade",
    titulo: "Criações da Comunidade",
    resumo: "Compartilhe grafos, desafios, experimentos e descobertas com outros usuários.",
    ferramentas: [],
    capacidades: ["Compartilhar grafos e desafios", "Publicar experimentos", "Divulgar descobertas e ver as de outros usuários"]
  }
];

/* Páginas simples (aguardando conteúdo) */
Graphos.secoes = {
  ranking: { titulo: "Ranking", texto: "O ranking chega quando o Graphos tiver contas e dados compartilhados entre estudantes. Por enquanto, seu progresso aparece na trilha e em Meu Espaço." },
  missoes: { titulo: "Missões", texto: "Aqui ficarão os desafios e objetivos para cumprir na plataforma." }
};

/* Meu Espaço */
Graphos.meuEspaco = [
  { titulo: "Experimentos salvos", texto: "Os experimentos que você guardar aparecem aqui.", icone: "experimento" },
  { titulo: "Histórico", texto: "Suas atividades recentes aparecem aqui.", icone: "lab" },
  { titulo: "Grafos criados", texto: "Os grafos que você criar no Explorador aparecem aqui.", icone: "rede" },
  { titulo: "Descobertas", texto: "Suas conclusões e descobertas ficam registradas aqui.", icone: "missoes" }
];
