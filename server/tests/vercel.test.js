import test from "node:test";
import assert from "node:assert/strict";

const handlers = [
  (await import("../../api/[...path].js")).default,
  (await import("../../api/auth/[...path].js")).default,
];

test("entrypoints ESM encaminham para o handler ESM", async () => {
  const nomes = ["DATABASE_URL", "JWT_SECRET", "VERCEL", "VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL"];
  const anteriores = new Map(nomes.map((nome) => [nome, process.env[nome]]));
  const erros = [];
  const erroOriginal = console.error;
  const respostas = [];
  try {
    for (const nome of nomes) delete process.env[nome];
    console.error = (mensagem) => erros.push(JSON.parse(mensagem));
    for (const handler of handlers) {
      const resposta = {
        headers: {},
        statusCode: 0,
        setHeader(nome, valor) { this.headers[nome] = valor; },
        end(corpo) { this.corpo = corpo; },
      };
      await handler({ url: "/api/auth/sessao" }, resposta);
      respostas.push(resposta);
    }
  } finally {
    console.error = erroOriginal;
    for (const [nome, valor] of anteriores) {
      if (valor === undefined) delete process.env[nome];
      else process.env[nome] = valor;
    }
  }
  for (const resposta of respostas) {
    assert.equal(resposta.statusCode, 500);
    assert.equal(resposta.headers["Content-Type"], "application/json; charset=utf-8");
    assert.deepEqual(JSON.parse(resposta.corpo), { mensagem: "O servidor está temporariamente indisponível." });
  }
  assert.equal(erros.length, handlers.length);
  assert.ok(erros.every((erro) => erro.etapa === "configuracao"));
});
