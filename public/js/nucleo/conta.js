/* Sessão e modo visitante: a sessão só é confirmada pelo cookie HttpOnly no servidor. */
(function () {
  var G = window.Graphos = window.Graphos || {};
  var body = document.body, raiz = body.dataset.raiz === undefined ? "../" : body.dataset.raiz;
  var paginaConta = body.dataset.conta !== undefined;
  var CHAVES = [
    "graphos.jornada", "graphos.trilha", "graphos.projeto", "graphos.atividade",
    "graphos.carteira", "graphos.config", "graphos.missoes", "graphos.cavalo"
  ];
  var PERMITIDAS = new Set(CHAVES);
  var MODO_LOCAL = "graphos_modo_local";
  var CONTA_ATIVA = "graphos_conta_ativa";
  var DADOS_VISITANTE = "graphos_visitante_dados";
  var CONTA_NOVA = "graphos_conta_nova";
  var estado = "verificando", usuario = null, prontoParaSincronizar = false;
  var suprimirSincronizacao = false, timerSincronizacao = null, sincronizacaoAtiva = null;
  var sincronizacaoNovamente = false, modoSolicitado = false;
  var aoAbrir = null, envioPendente = false;

  function sessaoGet(chave) {
    try { return sessionStorage.getItem(chave); } catch (e) { return null; }
  }
  function sessaoSet(chave, valor) {
    try { sessionStorage.setItem(chave, valor); return true; } catch (e) { return false; }
  }
  function sessaoRemover(chave) {
    try { sessionStorage.removeItem(chave); } catch (e) { /* sessão do navegador indisponível */ }
  }
  function armazenamentoGet(chave) {
    try { return localStorage.getItem(chave); } catch (e) { throw new Error("O armazenamento local não está disponível."); }
  }
  function dadosLocais() {
    var dados = {};
    CHAVES.forEach(function (chave) {
      var valor = armazenamentoGet(chave);
      if (valor !== null) dados[chave] = valor;
    });
    return dados;
  }
  function ordenar(dados) {
    var ordenado = {};
    CHAVES.forEach(function (chave) {
      if (Object.prototype.hasOwnProperty.call(dados, chave)) ordenado[chave] = dados[chave];
    });
    return JSON.stringify(ordenado);
  }
  function validarSnapshot(dados) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) throw new Error("O estado da conta recebido é inválido.");
    Object.keys(dados).forEach(function (chave) {
      if (!PERMITIDAS.has(chave) || typeof dados[chave] !== "string") throw new Error("O estado da conta recebido é inválido.");
    });
    return dados;
  }
  function aplicarDados(dados) {
    validarSnapshot(dados);
    suprimirSincronizacao = true;
    try {
      CHAVES.forEach(function (chave) {
        if (Object.prototype.hasOwnProperty.call(dados, chave)) localStorage.setItem(chave, dados[chave]);
        else localStorage.removeItem(chave);
      });
    } finally {
      suprimirSincronizacao = false;
    }
  }
  function marcarContaAtiva(id) {
    localStorage.setItem(CONTA_ATIVA, String(id));
  }
  function guardarVisitante() {
    if (armazenamentoGet(CONTA_ATIVA)) return;
    var dados = dadosLocais();
    if (Object.keys(dados).length) localStorage.setItem(DADOS_VISITANTE, JSON.stringify(dados));
  }
  function restaurarVisitante() {
    var ativo = armazenamentoGet(CONTA_ATIVA);
    if (!ativo) {
      guardarVisitante();
      return false;
    }
    var salvo = armazenamentoGet(DADOS_VISITANTE), dados = {};
    if (salvo) {
      try { dados = validarSnapshot(JSON.parse(salvo)); }
      catch (e) { throw new Error("Não foi possível recuperar os dados locais de visitante."); }
    }
    var mudou = ordenar(dadosLocais()) !== ordenar(dados);
    aplicarDados(dados);
    localStorage.removeItem(CONTA_ATIVA);
    return mudou;
  }
  function definirEstado(novo, pessoa, erro) {
    estado = novo;
    usuario = pessoa || null;
    G.conta.estado = novo;
    G.conta.usuario = usuario;
    G.conta.erro = erro || null;
    body.dataset.acesso = novo;
    body.dataset.acessoPronto = "true";
    document.dispatchEvent(new CustomEvent("graphos:acesso", { detail: { estado: novo, usuario: usuario, erro: erro || null } }));
  }
  function inicio() { return raiz + "index.html"; }
  function login() { return raiz + "paginas/entrar.html"; }
  function redirecionar(destino) { window.location.replace(destino); }

  function pedido(url, metodo, dados, keepalive) {
    if (!window.fetch) return Promise.reject(new Error("O navegador não oferece suporte à conexão com o servidor."));
    var opcoes = { credentials: "same-origin", cache: "no-store", headers: {} };
    if (metodo) {
      opcoes.method = metodo;
      opcoes.headers = { "Content-Type": "application/json", "X-Graphos-Request": "1" };
      opcoes.body = JSON.stringify(dados);
    }
    if (keepalive) opcoes.keepalive = true;
    var controle = window.AbortController ? new AbortController() : null;
    var prazo = controle && setTimeout(function () { controle.abort(); }, 12000);
    if (controle) opcoes.signal = controle.signal;
    return window.fetch(url, opcoes).then(function (r) {
      return r.text().then(function (texto) {
        var conteudo = {};
        if (texto) {
          try { conteudo = JSON.parse(texto); }
          catch (e) { var formato = new Error("O servidor devolveu uma resposta inválida."); formato.respostaInvalida = true; throw formato; }
        }
        if (!r.ok) {
          var erro = new Error(conteudo.mensagem || "O servidor não conseguiu concluir a solicitação.");
          erro.status = r.status;
          throw erro;
        }
        return conteudo;
      });
    }).catch(function (erro) {
      if (erro.status || erro.respostaInvalida) throw erro;
      throw new Error(erro.name === "AbortError" ? "O servidor demorou para responder." : "Sem conexão com o servidor. Tente novamente.");
    }).finally(function () { clearTimeout(prazo); });
  }

  function auth(rota, dados) {
    return pedido("/api/auth/" + rota, dados ? "POST" : null, dados);
  }
  function estadoServidor(metodo, dados, keepalive) {
    return pedido("/api/estado", metodo, dados, keepalive);
  }
  function mostrarErroSincronizacao(erro) {
    var faixa = document.getElementById("conta-sync-erro");
    if (!faixa) {
      faixa = document.createElement("aside");
      faixa.id = "conta-sync-erro";
      faixa.className = "conta-sync-erro";
      faixa.setAttribute("role", "alert");
      var texto = document.createElement("span");
      texto.textContent = "Não foi possível salvar seu progresso na conta: " + erro.message;
      var tentar = document.createElement("button");
      tentar.type = "button";
      tentar.textContent = "Tentar de novo";
      tentar.addEventListener("click", sincronizarAgora);
      faixa.appendChild(texto);
      faixa.appendChild(tentar);
      body.insertBefore(faixa, body.firstChild);
    }
    faixa.title = erro.message;
  }
  function limparErroSincronizacao() {
    var faixa = document.getElementById("conta-sync-erro");
    if (faixa) faixa.remove();
  }
  function sincronizarAgora(keepalive) {
    if (!prontoParaSincronizar || estado !== "autenticado") return Promise.resolve();
    if (sincronizacaoAtiva) {
      sincronizacaoNovamente = true;
      return sincronizacaoAtiva;
    }
    var dados;
    try { dados = dadosLocais(); }
    catch (erro) { mostrarErroSincronizacao(erro); return Promise.resolve(); }
    sincronizacaoAtiva = estadoServidor("PUT", { dados: dados }, keepalive)
      .then(limparErroSincronizacao)
      .catch(mostrarErroSincronizacao)
      .finally(function () {
        sincronizacaoAtiva = null;
        if (sincronizacaoNovamente) {
          sincronizacaoNovamente = false;
          sincronizarAgora(keepalive);
        }
      });
    return sincronizacaoAtiva;
  }
  function agendarSincronizacao() {
    if (suprimirSincronizacao || !prontoParaSincronizar || estado !== "autenticado") return;
    clearTimeout(timerSincronizacao);
    timerSincronizacao = setTimeout(function () { sincronizarAgora(false); }, 400);
  }
  function instalarObservadorDeArmazenamento() {
    var proto = window.Storage && window.Storage.prototype;
    if (!proto || proto.__graphosSincronizacao) return;
    var set = proto.setItem, remove = proto.removeItem, clear = proto.clear;
    Object.defineProperty(proto, "__graphosSincronizacao", { value: true });
    proto.setItem = function (chave, valor) {
      var resultado = set.call(this, chave, valor);
      if (this === localStorage && PERMITIDAS.has(String(chave))) agendarSincronizacao();
      return resultado;
    };
    proto.removeItem = function (chave) {
      var resultado = remove.call(this, chave);
      if (this === localStorage && PERMITIDAS.has(String(chave))) agendarSincronizacao();
      return resultado;
    };
    proto.clear = function () {
      var resultado = clear.call(this);
      if (this === localStorage) agendarSincronizacao();
      return resultado;
    };
  }
  function bloquearComErro(erro) {
    body.replaceChildren();
    var principal = document.createElement("main"), titulo = document.createElement("h1"), texto = document.createElement("p");
    principal.className = "acesso-bloqueio";
    titulo.textContent = "Não foi possível carregar sua conta";
    texto.textContent = erro.message + " Seu progresso não foi substituído.";
    var tentar = document.createElement("button");
    tentar.type = "button";
    tentar.textContent = "Tentar novamente";
    tentar.addEventListener("click", function () { window.location.reload(); });
    principal.appendChild(titulo);
    principal.appendChild(texto);
    principal.appendChild(tentar);
    if (G.conta.sair) {
      var sair = document.createElement("button");
      sair.type = "button";
      sair.textContent = "Sair da conta";
      sair.addEventListener("click", G.conta.sair);
      principal.appendChild(sair);
    }
    body.appendChild(principal);
    body.dataset.acessoPronto = "true";
  }
  function igual(a, b) { return ordenar(a) === ordenar(b); }
  async function sincronizarConta(pessoa) {
    var nova = sessaoGet(CONTA_NOVA) === String(pessoa.id);
    var idAtual = armazenamentoGet(CONTA_ATIVA);
    if (!idAtual) guardarVisitante();
    var remoto = await estadoServidor(null);
    var dados = validarSnapshot(remoto.dados || {});
    if (nova && remoto.dados === null) {
      await estadoServidor("PUT", { dados: dadosLocais() });
    } else if (!igual(dadosLocais(), dados) && !(aoAbrir && igual(aoAbrir, dados))) {
      aplicarDados(dados);
      marcarContaAtiva(pessoa.id);
      sessaoRemover(CONTA_NOVA);
      sessaoRemover(MODO_LOCAL);
      window.location.reload();
      return false;
    }
    marcarContaAtiva(pessoa.id);
    sessaoRemover(CONTA_NOVA);
    sessaoRemover(MODO_LOCAL);
    /* A própria página pode gravar ao abrir (ex.: graphos.cavalo). Isso é mudança local a enviar, não conflito. */
    envioPendente = !igual(dadosLocais(), nova && remoto.dados === null ? aoAbrir || {} : dados);
    return true;
  }
  function falhaAcesso(erro) {
    var local = sessaoGet(MODO_LOCAL) === "1" || modoSolicitado;
    if (paginaConta) {
      definirEstado(local ? "visitante" : "nao-autenticado", null, erro.status === 401 ? null : erro);
      return;
    }
    if (local) {
      try {
        if (restaurarVisitante()) { window.location.reload(); return; }
      } catch (e) { bloquearComErro(e); return; }
      definirEstado("visitante", null);
      return;
    }
    try {
      if (armazenamentoGet(CONTA_ATIVA)) restaurarVisitante();
      else guardarVisitante();
    } catch (e) { /* a navegação ao login continua necessária */ }
    estado = "nao-autenticado";
    G.conta.estado = estado;
    G.conta.usuario = null;
    G.conta.erro = erro || null;
    document.dispatchEvent(new CustomEvent("graphos:acesso", { detail: { estado: estado, usuario: null, erro: erro || null } }));
    redirecionar(login() + (erro.status ? "" : "?erro=servidor"));
  }
  function iniciar() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("modo") === "local") {
      modoSolicitado = true;
      sessaoSet(MODO_LOCAL, "1");
      params.delete("modo");
      var busca = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (busca ? "?" + busca : "") + window.location.hash);
    }
    instalarObservadorDeArmazenamento();
    /* Retrato antes de os scripts seguintes rodarem: é ele que se compara com o servidor. */
    try { aoAbrir = dadosLocais(); } catch (e) { aoAbrir = null; }
    var sessaoConfirmada = false;
    auth("sessao").then(async function (resposta) {
      var pessoa = resposta.usuario;
      if (!pessoa || pessoa.id == null) throw new Error("A sessão devolveu uma conta inválida.");
      sessaoConfirmada = true;
      G.conta.sair = sair;
      if (paginaConta) {
        sessaoRemover(MODO_LOCAL);
        definirEstado("autenticado", pessoa);
        redirecionar(inicio());
        return;
      }
      if (!await sincronizarConta(pessoa)) return;
      usuario = pessoa;
      estado = "autenticado";
      prontoParaSincronizar = true;
      definirEstado("autenticado", pessoa);
      if (envioPendente) agendarSincronizacao();
      window.addEventListener("pagehide", function () { sincronizarAgora(true); });
      window.addEventListener("storage", function (evento) {
        if (!evento.key || PERMITIDAS.has(evento.key)) agendarSincronizacao();
      });
    }).catch(function (erro) {
      if (sessaoConfirmada && erro.status === 401) {
        falhaAcesso(erro);
        return;
      }
      if (sessaoConfirmada && !paginaConta && sessaoGet(MODO_LOCAL) !== "1" && !modoSolicitado) {
        bloquearComErro(erro);
        return;
      }
      if (erro.status === 401) {
        falhaAcesso(erro);
        return;
      }
      if (paginaConta) {
        definirEstado(sessaoGet(MODO_LOCAL) === "1" ? "visitante" : "nao-autenticado", null, erro);
        return;
      }
      if (sessaoGet(MODO_LOCAL) === "1" || modoSolicitado) {
        try {
          if (restaurarVisitante()) { window.location.reload(); return; }
          definirEstado("visitante", null);
        } catch (falha) { bloquearComErro(falha); }
        return;
      }
      falhaAcesso(erro);
    });
  }

  function sair() {
    return auth("sair", {}).then(function () {
      prontoParaSincronizar = false;
      var falhaLocal = null;
      try { restaurarVisitante(); } catch (erro) { falhaLocal = erro; }
      sessaoRemover(MODO_LOCAL);
      G.conta.sair = null;
      window.location.assign(login() + "?saiu=1" + (falhaLocal ? "&erro=dados" : ""));
    }).catch(function (erro) {
      if (window.alert) window.alert(erro.message);
    });
  }

  G.conta = {
    estado: estado,
    usuario: null,
    erro: null,
    pronto: null,
    sessao: function () { return auth("sessao"); },
    entrar: function (dados) {
      return auth("entrar", dados).then(function (resposta) {
        sessaoRemover(MODO_LOCAL);
        return resposta;
      });
    },
    cadastrar: function (dados) {
      return auth("cadastro", dados).then(function (resposta) {
        if (!resposta.usuario || resposta.usuario.id == null || !sessaoSet(CONTA_NOVA, String(resposta.usuario.id)))
          throw new Error("Conta criada, mas o navegador não conseguiu preparar a sincronização inicial. Entre novamente para continuar.");
        sessaoRemover(MODO_LOCAL);
        return resposta;
      });
    },
  };
  G.conta.pronto = new Promise(function (resolve) {
    document.addEventListener("graphos:acesso", function () { resolve(G.conta.estado); }, { once: true });
  });
  iniciar();
})();
