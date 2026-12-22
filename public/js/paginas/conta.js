/* Login e cadastro (paginas/entrar.html e paginas/cadastro.html). */
(function () {
  var G = window.Graphos, tipo = document.body.dataset.conta;
  var form = document.getElementById("form"), aviso = document.getElementById("aviso");
  var botao = form.querySelector('[type="submit"]'), rotulo = botao.textContent, enviando = false;
  var INICIO = "../index.html"; /* destino fixo: não aceita redirecionamento vindo da URL */

  function avisar(t, classe) { aviso.textContent = t; aviso.className = "aviso" + (classe ? " aviso--" + classe : ""); }
  function marcar(campo, t) {
    var el = form.elements[campo];
    if (!el) return;
    document.getElementById("erro-" + campo).textContent = t;
    el.setAttribute("aria-invalid", t ? "true" : "false");
  }
  function carregar(sim) {
    enviando = sim;
    botao.disabled = sim;
    form.setAttribute("aria-busy", String(sim));
    botao.textContent = sim ? (tipo === "entrar" ? "Entrando…" : "Criando conta…") : rotulo;
  }
  function validar(d) {
    var e = {};
    if (tipo === "entrar") {
      if (!d.login.trim()) e.login = "Informe seu e-mail ou usuário.";
      if (!d.senha) e.senha = "Informe sua senha.";
      return e;
    }
    if (!/^[a-z0-9_]{3,30}$/i.test(d.usuario.trim())) e.usuario = "Use de 3 a 30 letras sem acento, números ou _.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = "Informe um e-mail válido.";
    if (d.senha.length < 8) e.senha = "A senha precisa ter pelo menos 8 caracteres.";
    if (!d.confirmacao) e.confirmacao = "Repita a senha.";
    else if (d.confirmacao !== d.senha) e.confirmacao = "As senhas não são iguais.";
    return e;
  }

  form.addEventListener("click", function (ev) {
    var b = ev.target.closest(".campo__olho");
    if (!b) return;
    var el = document.getElementById(b.getAttribute("aria-controls")), ver = el.type === "password";
    el.type = ver ? "text" : "password";
    b.textContent = ver ? "Ocultar" : "Mostrar";
    b.setAttribute("aria-pressed", String(ver));
  });
  form.addEventListener("input", function (ev) { marcar(ev.target.name, ""); });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (enviando) return;
    var d = {};
    Array.prototype.forEach.call(form.querySelectorAll("input"), function (el) { d[el.name] = el.value; marcar(el.name, ""); });
    var erros = validar(d), nomes = Object.keys(erros);
    if (nomes.length) {
      nomes.forEach(function (n) { marcar(n, erros[n]); });
      avisar("Revise os campos destacados.", "erro");
      form.elements[nomes[0]].focus();
      return;
    }
    delete d.confirmacao;
    carregar(true);
    avisar("", "");
    G.conta[tipo === "entrar" ? "entrar" : "cadastrar"](d).then(function (r) {
      botao.textContent = "Pronto";
      avisar((tipo === "entrar" ? "Login feito. " : "Conta criada. ") + "Abrindo o Graphos…", "ok");
      setTimeout(function () { location.assign(INICIO); }, 900);
    }, function (e) {
      carregar(false);
      avisar(e.message, "erro");
      var c = Object.keys(e.campos || {});
      c.forEach(function (n) { marcar(n, e.campos[n]); });
      if (c.length && form.elements[c[0]]) form.elements[c[0]].focus();
    });
  });

  if (/[?&]saiu=1/.test(location.search)) avisar("Você saiu da conta.", "ok");
  /* Quem já tem sessão vai direto para o Graphos. Falhas aqui não atrapalham o formulário. */
  G.conta.sessao().then(function (r) {
    carregar(true);
    botao.textContent = "Conectado";
    avisar("Você já está conectado como " + r.usuario.usuario + ". Abrindo o Graphos…", "ok");
    setTimeout(function () { location.replace(INICIO); }, 900);
  }, function () {});
})();
