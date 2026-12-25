import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, appendFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { carregar } from "../../src/config/env.js";
import { conectar } from "../../src/config/database.js";
import { migrar } from "../../src/services/migrations.js";
import { modelos } from "../../src/models/index.js";
import { criarApp } from "../../src/app.js";

const url = process.env.TEST_DATABASE_URL;
assert.ok(url && new URL(url).pathname.includes("test"), "defina TEST_DATABASE_URL para um banco de teste");
const site = "https://graphosweb.vercel.app";
const config = carregar({
  DATABASE_URL: url,
  JWT_SECRET: "x".repeat(40),
  VERCEL_PROJECT_PRODUCTION_URL: new URL(site).host,
});
const db = conectar(config.banco), M = modelos(db);
let servidor, base;
before(async () => {
  await db.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  assert.deepEqual(await migrar(db), ["001_inicial.sql", "002_remover_nome_usuario.sql", "003_estado_usuarios.sql", "004_ranking.sql"]);
  servidor = criarApp({ config, db, limiteApi: 8 }).listen(0);
  base = "http://127.0.0.1:" + servidor.address().port;
});
after(async () => { servidor.close(); await db.close(); });
const pedir = (rota, opcoes = {}, ip = "10.0.0.1") => fetch(base + rota, { ...opcoes, headers: { "X-Forwarded-For": ip, ...opcoes.headers } });
const novo = () => M.usuarios.create({ nome_usuario: "ana", email: "ana@ex.com", senha_hash: "h" });

test("migrar de novo não faz nada; arquivo alterado é recusado", async () => {
  assert.deepEqual(await migrar(db), []);
  const dir = await mkdtemp(join(tmpdir(), "mig-"));
  await cp(new URL("../../db/migrations/", import.meta.url), dir, { recursive: true });
  await appendFile(join(dir, "001_inicial.sql"), "-- mudou");
  await assert.rejects(migrar(db, pathToFileURL(dir + "/")), /alterada/);
});
test("cada modelo corresponde à sua tabela, e todas têm RLS", async () => {
  for (const m of Object.values(M)) await m.findAll({ limit: 1 });
  const [sem] = await db.query("SELECT relname FROM pg_class WHERE relkind='r' AND relnamespace='public'::regnamespace AND NOT relrowsecurity");
  assert.deepEqual(sem, []);
});
test("restrições: e-mail único, recompensa única, valor positivo e exclusão em cascata", async () => {
  const u = await novo();
  await assert.rejects(novo());
  const tx = { usuario_id: u.id, chave: "fase:1.1", tipo: "credito", valor: 10, motivo: "Fase" };
  const r = await Promise.allSettled([1, 2, 3, 4, 5].map(() => M.transacoes.create(tx, { fields: Object.keys(tx) })));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 1);
  await assert.rejects(M.transacoes.create({ ...tx, chave: "x", valor: -5 }, { fields: Object.keys(tx) }));
  await u.destroy();
  assert.equal(await M.transacoes.count(), 0);
});
test("saúde consulta o banco", async () => {
  assert.equal((await pedir("/health")).status, 200);
  assert.equal((await (await pedir("/api/saude")).json()).ok, true);
});
test("estado é privado à sessão e sincroniza só chaves Graphos conhecidas", async () => {
  const cadastro = await pedir("/api/auth/cadastro", {
    method: "POST",
    headers: { Origin: site, "X-Graphos-Request": "1", "Content-Type": "application/json" },
    body: JSON.stringify({ usuario: "ana", email: "ana@ex.com", senha: "segredo-123" }),
  }, "10.0.0.7");
  assert.equal(cadastro.status, 201);
  const cookie = cadastro.headers.get("set-cookie").split(";")[0];
  assert.equal((await pedir("/api/estado", { headers: { Cookie: cookie } }, "10.0.0.7")).status, 200);
  const enviar = (dados) => pedir("/api/estado", {
    method: "PUT",
    headers: { Origin: site, "X-Graphos-Request": "1", "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ dados }),
  }, "10.0.0.7");
  assert.equal((await enviar({ "graphos.jornada": "{\"v\":3}" })).status, 200);
  assert.deepEqual((await (await pedir("/api/estado", { headers: { Cookie: cookie } }, "10.0.0.7")).json()).dados, { "graphos.jornada": "{\"v\":3}" });
  assert.equal((await enviar({ "graphos_privado": "x" })).status, 400);
  assert.equal((await pedir("/api/estado", {}, "10.0.0.7")).status, 401);
});
test("CORS e CSRF", async () => {
  const pre = await pedir("/api/x", { method: "OPTIONS", headers: { Origin: site } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), site);
  assert.equal((await pedir("/api/saude", { headers: { Origin: "https://mal.example" } })).status, 403);
  const post = (headers) => pedir("/api/x", { method: "POST", headers }, "10.0.0.2");
  assert.equal((await post({})).status, 403);
  assert.equal((await post({ Origin: site })).status, 403);
  assert.equal((await post({ Origin: site, "X-Graphos-Request": "1" })).status, 404);
});
test("limite por IP, com Retry-After", async () => {
  const s = [];
  for (let i = 0; i < 10; i++) s.push((await pedir("/api/saude", {}, "10.0.0.9")).status);
  assert.deepEqual(s, [200, 200, 200, 200, 200, 200, 200, 200, 429, 429]);
  assert.ok((await pedir("/api/saude", {}, "10.0.0.9")).headers.get("retry-after"));
});
test("produção recusa configuração incompleta", () => {
  assert.throws(() => carregar({ NODE_ENV: "production", DATABASE_URL: url }), /JWT_SECRET/);
  assert.throws(() => carregar({ DATABASE_URL: url, JWT_SECRET: "curto" }), /JWT_SECRET/);
  assert.deepEqual(carregar({ NODE_ENV: "production", DATABASE_URL: url, JWT_SECRET: "x".repeat(40) }).banco.ssl, { rejectUnauthorized: true });
});

test("ranking no PostgreSQL: calcula uma vez, preserva microssegundos e não expõe dados", async () => {
  const u = await M.usuarios.create({ nome_usuario: "bia", email: "bia@ex.com", senha_hash: "h" });
  const jornada = JSON.stringify({ v: 3, done: { "1.1": { at: 0 } } });
  await db.query("INSERT INTO estado_usuarios (usuario_id, dados) VALUES (:id, :dados)",
    { replacements: { id: u.id, dados: JSON.stringify({ "graphos.jornada": jornada }) } });
  const ler = async () => (await pedir("/api/ranking", {}, "10.0.0.9")).json();
  const primeira = await ler();
  assert.deepEqual(primeira.top.find((l) => l.usuario === "bia"), { posicao: 1, usuario: "bia", fases: 1, ofensiva: 0, voce: false });
  const [pendentes] = await db.query("SELECT 1 FROM estado_usuarios e LEFT JOIN ranking r USING (usuario_id) WHERE r.base_em IS DISTINCT FROM e.atualizado_em");
  assert.deepEqual(pendentes, []);
  assert.deepEqual(await ler(), primeira);
});
