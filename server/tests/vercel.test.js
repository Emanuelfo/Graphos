import test from "node:test";
import assert from "node:assert/strict";
import handler from "../src/vercel.js";

test("falha ao iniciar a API retorna JSON sem expor detalhes internos", async () => {
  const nomes = ["DATABASE_URL", "DATABASE_SSL_CA", "LIMIT_SECRET", "CORS_ORIGINS", "VERCEL"];
  const anteriores = new Map(nomes.map((nome) => [nome, process.env[nome]]));
  const erros = [];
  const erroOriginal = console.error;
  const resposta = {
    headers: {},
    statusCode: 0,
    setHeader(nome, valor) { this.headers[nome] = valor; },
    end(corpo) { this.corpo = corpo; },
  };
  try {
    for (const nome of nomes) delete process.env[nome];
    console.error = (mensagem) => erros.push(JSON.parse(mensagem));
    await handler({ url: "/api/auth/sessao" }, resposta);
  } finally {
    console.error = erroOriginal;
    for (const [nome, valor] of anteriores) {
      if (valor === undefined) delete process.env[nome];
      else process.env[nome] = valor;
    }
  }
  assert.equal(resposta.statusCode, 500);
  assert.equal(resposta.headers["Content-Type"], "application/json; charset=utf-8");
  assert.deepEqual(JSON.parse(resposta.corpo), { mensagem: "O servidor está temporariamente indisponível." });
  assert.equal(erros[0].etapa, "configuracao");
});
