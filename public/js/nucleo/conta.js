/* Sessão no navegador. O token fica em cookie HttpOnly; aqui só há um aviso de "talvez conectado",
   para visitantes não chamarem a API. O progresso continua local, com ou sem conta. */
(function () {
  var G = window.Graphos = window.Graphos || {};
  var CHAVE = "graphos_conta";
  function marca(v) { try { if (v) localStorage.setItem(CHAVE, "1"); else localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ } }
  function marcada() { try { return localStorage.getItem(CHAVE) === "1"; } catch (e) { return false; } }

  function pedir(rota, dados) {
    var op = { credentials: "same-origin", headers: {} };
    if (dados) { op.method = "POST"; op.body = JSON.stringify(dados); op.headers = { "Content-Type": "application/json", "X-Graphos-Request": "1" }; }
    var controle = window.AbortController ? new AbortController() : null;
    var prazo = controle && setTimeout(function () { controle.abort(); }, 60000);
    if (controle) op.signal = controle.signal;
    return fetch("/api/auth/" + rota, op).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (c) {
        if (r.ok && c.usuario) marca(true);
        if (r.ok) return c;
        var erro = new Error(c.mensagem && r.status !== 404 ? c.mensagem : "O servidor de contas não está disponível agora. Você pode continuar sem conta.");
        erro.status = r.status; erro.campos = c.campos || {};
        throw erro;
      });
    }, function () {
      throw new Error("Sem conexão com o servidor. Tente de novo ou continue sem conta.");
    }).finally(function () { clearTimeout(prazo); });
  }

  function sair() {
    return pedir("sair", {}).then(function () { marca(false); location.assign((G.url ? G.url("paginas/entrar.html") : "entrar.html") + "?saiu=1"); },
      function (e) { if (window.alert) window.alert(e.message); });
  }

  G.conta = {
    sessao: function () { return pedir("sessao"); },
    entrar: function (d) { return pedir("entrar", d); },
    cadastrar: function (d) { return pedir("cadastro", d); }
  };
  if (marcada()) {
    G.conta.sair = sair;
    if (document.body.dataset.conta === undefined && window.fetch) pedir("sessao").catch(function (e) {
      if (e.status === 401) { marca(false); delete G.conta.sair; }
    });
  }
})();
