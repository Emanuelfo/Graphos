import test from "node:test";
import assert from "node:assert/strict";
import { carregar } from "../../src/config/env.js";
import { origemECsrf } from "../../src/middlewares/protecao.js";

const databaseUrl = "postgresql://graphos:example@localhost:5432/graphos";
const jwtSecret = "a".repeat(40);

function executarOrigem({ origens, permitirLocal = false, origem, metodo = "POST", cabecalho = "1" }) {
  let continuou = false;
  const resposta = {
    headers: {},
    vary() { return this; },
    set(headers) { Object.assign(this.headers, headers); return this; },
    status(status) { this.statusCode = status; return this; },
    json(body) { this.body = body; return this; },
    sendStatus(status) { this.statusCode = status; return this; },
  };
  const requisicao = {
    method: metodo,
    get(nome) {
      if (nome === "Origin") return origem;
      if (nome === "X-Graphos-Request") return cabecalho;
      return undefined;
    },
  };
  origemECsrf(origens, permitirLocal)(requisicao, resposta, () => { continuou = true; });
  return { resposta, continuou };
}

test("produção exige somente DATABASE_URL e JWT_SECRET", () => {
  const config = carregar({ NODE_ENV: "production", DATABASE_URL: databaseUrl, JWT_SECRET: jwtSecret });
  assert.deepEqual(config.banco.ssl, { rejectUnauthorized: true });
  assert.ok(config.origens.includes("https://graphosweb.vercel.app"));
  assert.equal(config.limiteSegredo.length, 32);
  assert.notDeepEqual(config.limiteSegredo, Buffer.from(jwtSecret));
});

test("CA TLS opcional aceita quebras reais e escapadas sem desativar validação", () => {
  const ca = "-----BEGIN CERTIFICATE-----\ncertificado\n-----END CERTIFICATE-----";
  for (const valor of [ca, ca.replace(/\n/g, "\\n")]) {
    const config = carregar({
      NODE_ENV: "production",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: jwtSecret,
      DATABASE_SSL_CA: valor,
    });
    assert.deepEqual(config.banco.ssl, { rejectUnauthorized: true, ca });
  }
});

test("nomes de ambiente em minúsculas também são aceitos", () => {
  const config = carregar({ NODE_ENV: "production", database_url: databaseUrl, jwt_secret: jwtSecret });
  assert.equal(config.banco.url, databaseUrl);
  assert.equal(config.limiteSegredo.length, 32);
});

test("domínios Vercel são incluídos sem variáveis de CORS", () => {
  const config = carregar({
    NODE_ENV: "production",
    DATABASE_URL: databaseUrl,
    JWT_SECRET: jwtSecret,
    VERCEL_URL: "graphos-preview.vercel.app",
    VERCEL_PROJECT_PRODUCTION_URL: "graphosweb.vercel.app",
  });
  assert.ok(config.origens.includes("https://graphos-preview.vercel.app"));
  assert.ok(config.origens.includes("https://graphosweb.vercel.app"));
});

test("segredo ausente ou curto é recusado", () => {
  assert.throws(() => carregar({ DATABASE_URL: databaseUrl }), /JWT_SECRET/);
  assert.throws(() => carregar({ DATABASE_URL: databaseUrl, JWT_SECRET: "curto" }), /JWT_SECRET/);
});

test("CSRF permite a origem Graphos e bloqueia origens externas", () => {
  const config = carregar({ NODE_ENV: "production", DATABASE_URL: databaseUrl, JWT_SECRET: jwtSecret });
  const permitido = executarOrigem({ origens: config.origens, origem: "https://graphosweb.vercel.app" });
  assert.equal(permitido.continuou, true);
  assert.equal(permitido.resposta.headers["Access-Control-Allow-Origin"], "https://graphosweb.vercel.app");

  const bloqueado = executarOrigem({ origens: config.origens, origem: "https://mal.example" });
  assert.equal(bloqueado.resposta.statusCode, 403);
});

test("desenvolvimento aceita somente origens HTTP de loopback", () => {
  const local = executarOrigem({ origens: [], permitirLocal: true, origem: "http://localhost:8080" });
  assert.equal(local.continuou, true);

  const remoto = executarOrigem({ origens: [], permitirLocal: true, origem: "http://localhost.example:8080" });
  assert.equal(remoto.resposta.statusCode, 403);
});
