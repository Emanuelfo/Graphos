/* Meu Espaço: progresso do estudante (resumo, exportar, importar) e áreas pessoais.
   Os cálculos vêm do motor da jornada; a cópia e a importação, de js/nucleo/importacao.js. */
(function () {
  var G = window.Graphos, J = G.jornada, I = window.GraphosImportacao;
  var io = {
    read: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    write: function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  var raiz = document.getElementById("conteudo");

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function resumoHtml() {
    var r = J.summary();
    return '<dl class="resumo">' +
      "<div><dt>XP</dt><dd>" + r.xp + " <small>de " + r.xpMax + "</small></dd></div>" +
      "<div><dt>Fases</dt><dd>" + r.done + " <small>de " + r.total + "</small></dd></div>" +
      "<div><dt>Seções concluídas</dt><dd>" + r.worldsDone + " <small>de " + J.WORLDS.length + "</small></dd></div>" +
      "<div><dt>Conquistas</dt><dd>" + r.ach + " <small>de " + r.achTotal + "</small></dd></div></dl>";
  }

  function desenhar(msg, tipo, confirmar) {
    raiz.innerHTML =
      '<a class="voltar" href="perfil.html">' + G.icone("voltar", 18) + "Perfil</a>" +
      '<header class="cabecalho-pagina"><h1>Meu Espaço</h1><p>Tudo o que você produz no Graphos fica reunido aqui.</p></header>' +
      '<section class="cartao painel-progresso" aria-labelledby="t-prog"><h2 id="t-prog">Progresso</h2>' + resumoHtml() +
      '<p class="mut">O progresso fica salvo neste navegador e neste dispositivo.</p>' +
      '<div class="acoes"><button class="botao" type="button" id="exportar">Exportar progresso</button>' +
      '<label class="botao botao--sec" for="arquivo">Importar progresso</label>' +
      '<input id="arquivo" class="sr-only" type="file" accept="application/json,.json"></div>' +
      (msg ? '<p class="aviso aviso--' + (tipo || "info") + '" role="status">' + esc(msg) + "</p>" : "") +
      (confirmar ? '<div class="acoes"><button class="botao" type="button" id="substituir">Substituir o progresso atual</button><button class="botao botao--sec" type="button" id="cancelar">Cancelar</button></div>' : "") +
      "</section>" +
      '<div class="grade">' + G.meuEspaco.map(function (a) {
        return '<section class="cartao"><span class="cartao__icone">' + G.icone(a.icone, 22) + "</span><h2>" + a.titulo + "</h2><p>" + a.texto + "</p></section>";
      }).join("") + "</div>";
    ligar();
  }

  var pendente = null;
  function ligar() {
    document.getElementById("exportar").addEventListener("click", function () {
      G.download("graphos-progresso.json", I.exportar(io), "application/json");
    });
    document.getElementById("arquivo").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var leitor = new FileReader();
      leitor.onload = function () { tentar(String(leitor.result), false); };
      leitor.onerror = function () { desenhar("Não foi possível ler o arquivo.", "erro"); };
      leitor.readAsText(f);
    });
    var sub = document.getElementById("substituir"), can = document.getElementById("cancelar");
    if (sub) sub.addEventListener("click", function () { tentar(pendente, true); });
    if (can) can.addEventListener("click", function () { pendente = null; desenhar(); });
  }

  function tentar(texto, substituir) {
    var r = I.importar(io, texto, { substituir: substituir });
    if (r.precisaConfirmar) { pendente = texto; desenhar("Já existe progresso neste navegador. Se continuar, o progresso atual será guardado como cópia e substituído.", "info", true); return; }
    pendente = null;
    if (!r.ok) { desenhar(r.erro, "erro"); return; }
    J.reload();
    desenhar("Progresso importado. Uma cópia do que havia antes foi guardada neste navegador.", "ok");
  }

  /* Exportação baixa um arquivo: utilitário compartilhado de interface */
  G.download = G.download || function (nome, texto, tipo) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([texto], { type: tipo || "text/plain" }));
    a.download = nome; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };

  desenhar();
})();
