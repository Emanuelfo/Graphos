import test from "node:test";
import assert from "node:assert/strict";
import { criarServico } from "../../src/services/authService.js";
import { memoria } from "./memoria.js";

const ana = { usuario: "Ana_1", email: "Ana@ex.com", senha: "segredo-123" };
test("cadastro, login por e-mail ou usuário, sessão e saída", async () => {
  const repo = memoria(), s = criarServico(repo);
  const c = await s.cadastrar(ana);
  assert.equal(c.status, 201);
  assert.ok(!repo.usuarios[0].senha_hash.includes(ana.senha));
  assert.ok(!repo.sessoes.has(c.token), "o banco guarda só o hash do token");
  assert.equal(c.corpo.usuario.senha_hash, undefined);
  for (const login of ["ana@ex.com", "ANA_1"]) assert.equal((await s.entrar({ login, senha: ana.senha })).status, 200);
  assert.equal((await s.sessao(c.token)).status, 200);
  await s.sair(c.token);
  assert.equal((await s.sessao(c.token)).status, 401);
});
test("validação, duplicados e credenciais erradas", async () => {
  const s = criarServico(memoria());
  assert.deepEqual(Object.keys((await s.cadastrar({})).corpo.campos), ["usuario", "email", "senha"]);
  await s.cadastrar(ana);
  assert.ok((await s.cadastrar({ ...ana, usuario: "outra" })).corpo.campos.email);
  assert.ok((await s.cadastrar({ ...ana, email: "b@ex.com" })).corpo.campos.usuario);
  const a = await s.entrar({ login: "ana_1", senha: "errada-123" }), b = await s.entrar({ login: "ninguem", senha: "errada-123" });
  assert.equal(a.status, 401);
  assert.deepEqual(a.corpo, b.corpo);
});
