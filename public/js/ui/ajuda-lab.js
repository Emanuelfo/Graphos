/* Apresentação e ajuda dos experimentos. Só abre diálogos: não toca no estado da ferramenta. */
(function () {
  var p = location.pathname, q = location.search;
  var id = /960/.test(p) ? "x960" : /cavalos/.test(p) ? (/hip=1/.test(q) ? "hip" : "pecas") : /rede=/.test(q) ? "redes" : /algo=1/.test(q) ? "algo" : "grafos";
  /* nome, desenho, objetivo, como funciona, passos, regras, investigar */
  var T = {
    grafos: ["Explorador de Grafos", "① — ② — ③", "Construir grafos e ver suas propriedades mudarem.", "Cada mudança recalcula graus, componentes e Euler.", ["Em Vértice, toque no quadro.", "Em Aresta, toque em dois vértices.", "Use Mover, Apagar e Desfazer."], ["O número no vértice é o grau.", "Ligar o mesmo par de novo remove a aresta.", "Reiniciar limpa o quadro."], ["A soma dos graus pode ser ímpar?", "Quando existe circuito de Euler?"]],
    algo: ["Buscas e caminhos", "① → ② → ③", "Acompanhar buscas e caminhos passo a passo.", "Os vértices visitados ficam amarelos, um por vez.", ["Escolha BFS, DFS ou Rota.", "Toque na origem (na Rota, também no destino).", "Use Passo, Voltar ou Rodar."], ["Vizinhos são visitados do menor número ao maior.", "Rota usa o menor número de arestas.", "Você pode editar o grafo e repetir."], ["BFS e DFS visitam na mesma ordem?", "Como uma nova aresta muda a rota?"]],
    pecas: ["Tabuleiro de peças", "♞ → ▢", "Investigar movimentos de peças como um grafo.", "Cada casa é um vértice; cada movimento possível, uma ligação.", ["Em Mover, toque na peça e numa casa marcada.", "Em Peças e Casas, monte o tabuleiro.", "Veja como casas, ligações ou grafo."], ["Os números são saltos mínimos, sem considerar outras peças.", "A peça escolhida vale para todas.", "Mudar linhas ou colunas recomeça."], ["Alguma casa fica isolada?", "Dá para trocar os cavalos de cor?"]],
    hip: ["Teste de hipóteses", "? = ✓", "Prever uma propriedade do tabuleiro e conferir.", "Ligações e componentes ficam ocultas até a conferência.", ["Escolha a peça, o tamanho e as casas.", "Escolha Ligações ou Componentes e escreva o palpite.", "Toque em Conferir."], ["Editar o tabuleiro oculta o resultado de novo.", "Componente é um grupo de casas ligadas entre si.", "Não há pontos nem limite de tentativas."], ["Retirar uma casa sempre reduz as ligações?", "Que peça divide o tabuleiro em grupos?"]],
    redes: ["Redes do mundo", "◉ — ◉ — ◉", "Explorar situações reais representadas por grafos.", "Cada ponto é um elemento da rede; cada linha, uma ligação.", ["Escolha a rede no topo.", "Apague ou crie ligações.", "Rode uma busca ou rota."], ["O número no vértice é o grau.", "Reiniciar restaura a rede escolhida.", "Os caminhos não consideram distâncias nem pesos."], ["Que ligação, se cair, separa a rede?", "Qual é a rota com menos trechos?"]],
    x960: ["Xadrez 960", "♜ ⇄ ♞", "Explorar as posições iniciais do Xadrez 960.", "Cada posição válida recebe um número de 0 a 959.", ["Toque em duas peças para trocá-las.", "Digite um número ou toque em Sortear.", "Use Anterior e Próxima."], ["Bispos em casas de cores diferentes.", "Rei entre as duas torres.", "Tradicional mostra a posição 518."], ["Que trocas mantêm a posição válida?", "Por que a dama tem 6 escolhas?"]]
  }[id];
  function ul(l, tag) { return "<" + tag + ">" + l.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</" + tag + ">"; }
  function dialogo(cls, html) { var d = document.createElement("dialog"); d.className = "guia " + cls; d.setAttribute("aria-label", T[0]); d.innerHTML = html; document.body.appendChild(d); return d; }
  var intro = dialogo("guia-intro", '<a class="ex-voltar" href="laboratorio.html" aria-label="Voltar ao Laboratório">←</a><div class="guia-figura" aria-hidden="true">' + T[1] + "</div><h2>" + T[0] + "</h2><p><strong>" + T[2] + "</strong></p><p>" + T[3] + "</p><section><h3>Como usar</h3>" + ul(T[4], "ol") + "</section><section><h3>Para investigar</h3>" + ul(T[6], "ul") + '</section><button class="lab-btn guia-ok" autofocus>Começar experimento</button>');
  var ajuda = dialogo("guia-ajuda", "<h2>" + T[0] + "</h2><p>" + T[2] + '</p><div class="guia-abas">' + ["Usar", "Regras", "Investigar"].map(function (n, i) { return '<button class="lab-btn" data-aba="' + i + '" aria-pressed="' + !i + '">' + n + "</button>"; }).join("") + "</div>" +
    [ul(T[4], "ol"), ul(T[5], "ul"), ul(T[6], "ul")].map(function (h, i) { return '<div class="guia-corpo"' + (i ? " hidden" : "") + ">" + h + "</div>"; }).join("") + '<button class="lab-btn guia-ok">Voltar ao experimento</button>');
  [intro, ajuda].forEach(function (d) { d.querySelector(".guia-ok").addEventListener("click", function () { d.close(); }); });
  ajuda.addEventListener("click", function (e) {
    var a = e.target.dataset.aba; if (a === undefined) return;
    ajuda.querySelectorAll("[data-aba]").forEach(function (b, i) { b.setAttribute("aria-pressed", i === +a); });
    ajuda.querySelectorAll(".guia-corpo").forEach(function (c, i) { c.hidden = i !== +a; });
  });
  var b = document.createElement("button"); b.className = "lab-btn guia-botao"; b.textContent = "?"; b.setAttribute("aria-label", "Ajuda");
  b.addEventListener("click", function () { document.dispatchEvent(new Event("lab-ajuda")); ajuda.showModal(); });
  document.querySelector(".ex-topo").appendChild(b);
  intro.showModal();
})();
