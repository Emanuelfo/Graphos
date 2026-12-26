/* Configurações: reduzir animações (js/nucleo/preferencias.js) e cópia do progresso (js/nucleo/importacao.js). */
(function () {
  var G = window.Graphos;
  var pref = G.preferencias;
  var ligado = pref ? pref.reduzirAnimacoes() : false;
  document.getElementById("conteudo").innerHTML =
    '<header class="cabecalho-pagina"><h1>Configurações</h1></header>' +
    '<div class="info">' +
    '<section class="cartao opcao"><div class="opcao__texto"><h2 id="op-motion">Reduzir animações</h2>' +
    "<p>Desliga transições e movimentos. Se isto estiver desligado, o Graphos segue a configuração do seu dispositivo.</p></div>" +
    '<button type="button" class="interruptor" id="motion" role="switch" aria-labelledby="op-motion" aria-checked="' + ligado + '"></button></section>' +
    '<section class="cartao"><h2>Meu progresso e meus dados</h2>' +
    "<p>Guarde uma cópia do seu progresso em um arquivo ou importe uma cópia salva.</p>" +
    '<div class="acoes"><button class="botao" type="button" id="exportar">Exportar progresso</button>' +
    '<button class="botao botao--sec" type="button" id="importar">Importar progresso</button>' +
    '<input id="arquivo" type="file" accept="application/json,.json" hidden></div>' +
    '<p class="aviso" id="aviso-dados" role="status" hidden></p>' +
    '<div class="acoes" id="confirmar-dados" hidden><button class="botao" type="button" id="substituir">Substituir o progresso atual</button>' +
    '<button class="botao botao--sec" type="button" id="cancelar">Cancelar</button></div></section>' +
    "</div>";
  var b = document.getElementById("motion");
  b.addEventListener("click", function () {
    if (!pref) return;
    var novo = b.getAttribute("aria-checked") !== "true";
    pref.definir("reduzirAnimacoes", novo);
    b.setAttribute("aria-checked", String(novo));
    pref.aplicar();
  });

  var I = window.GraphosImportacao, pendente = null;
  var io = {
    read: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    write: function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  function el(id) { return document.getElementById(id); }
  function avisar(texto, tipo) {
    var a = el("aviso-dados");
    a.textContent = texto || "";
    a.className = "aviso" + (tipo ? " aviso--" + tipo : "");
    a.hidden = !texto;
    el("confirmar-dados").hidden = !pendente;
  }
  function tentar(texto, substituir) {
    var r = I.importar(io, texto, { substituir: substituir });
    pendente = r.precisaConfirmar ? texto : null;
    if (r.precisaConfirmar) return avisar("Já existe progresso neste navegador. Se continuar, o progresso atual será guardado como cópia e substituído.");
    if (!r.ok) return avisar(r.erro, "erro");
    G.jornada.reload();
    avisar("Progresso importado. Uma cópia do que havia antes foi guardada neste navegador.", "ok");
  }
  el("exportar").addEventListener("click", function () {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([I.exportar(io)], { type: "application/json" }));
    a.download = "graphos-progresso.json";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  el("importar").addEventListener("click", function () { el("arquivo").click(); });
  el("arquivo").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var leitor = new FileReader();
    leitor.onload = function () { tentar(String(leitor.result), false); };
    leitor.onerror = function () { pendente = null; avisar("Não foi possível ler o arquivo.", "erro"); };
    leitor.readAsText(f);
    e.target.value = "";
  });
  el("substituir").addEventListener("click", function () { tentar(pendente, true); });
  el("cancelar").addEventListener("click", function () { pendente = null; avisar(); });
})();
