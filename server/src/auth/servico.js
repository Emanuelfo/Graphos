/* Regras de conta, sem Express nem banco: o repositório é injetado (ver repo.js). */
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derivar = promisify(scrypt);
export const DURACAO_MS = 7 * 86400000;

export async function gerarHash(senha) {
  const sal = randomBytes(16);
  return "scrypt:" + sal.toString("hex") + ":" + (await derivar(senha, sal, 64)).toString("hex");
}
async function conferir(senha, guardado) {
  const [, sal, hash] = guardado.split(":");
  return timingSafeEqual(await derivar(senha, Buffer.from(sal, "hex"), 64), Buffer.from(hash, "hex"));
}
const hashToken = (t) => createHash("sha256").update(t).digest("hex");
const texto = (v) => (typeof v === "string" ? v : "");
const publico = (u) => ({ id: u.id, usuario: u.nome_usuario, email: u.email });
const falha = (status, mensagem, campos) => ({ status, corpo: { mensagem, ...(campos && { campos }) } });
const duplicado = () => falha(409, "Já existe uma conta com esses dados.");

export function criarServico(repo) {
  const falso = gerarHash("senha-inexistente"); /* mesmo custo quando o usuário não existe */
  async function abrir(u, status) {
    const token = randomBytes(32).toString("base64url");
    await repo.criarSessao({ token_hash: hashToken(token), usuario_id: u.id, expira_em: new Date(Date.now() + DURACAO_MS) });
    return { status, corpo: { usuario: publico(u) }, token };
  }
  return {
    async cadastrar(d = {}) {
      const nome_usuario = texto(d.usuario).trim().toLowerCase();
      const email = texto(d.email).trim().toLowerCase(), senha = texto(d.senha), campos = {};
      if (!/^[a-z0-9_]{3,30}$/.test(nome_usuario)) campos.usuario = "Use de 3 a 30 letras sem acento, números ou _.";
      if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) campos.email = "Informe um e-mail válido.";
      if (senha.length < 8 || senha.length > 128) campos.senha = "A senha precisa ter de 8 a 128 caracteres.";
      if (Object.keys(campos).length) return falha(400, "Revise os campos destacados.", campos);
      if (await repo.porLogin(email)) return falha(409, "Revise os campos destacados.", { email: "Este e-mail já tem conta." });
      if (await repo.porLogin(nome_usuario)) return falha(409, "Revise os campos destacados.", { usuario: "Este nome de usuário já está em uso." });
      let u;
      try { u = await repo.criarUsuario({ nome_usuario, email, senha_hash: await gerarHash(senha) }); }
      catch (e) { if (e.name === "SequelizeUniqueConstraintError") return duplicado(); throw e; }
      return abrir(u, 201);
    },
    async entrar(d = {}) {
      const login = texto(d.login).trim().toLowerCase(), senha = texto(d.senha);
      if (!login || !senha || senha.length > 128) return falha(400, "Informe seu e-mail ou usuário e a senha.");
      const u = await repo.porLogin(login);
      const certa = await conferir(senha, u ? u.senha_hash : await falso);
      if (!u || !certa) return falha(401, "E-mail, usuário ou senha incorretos.");
      return abrir(u, 200);
    },
    async sessao(token) {
      const u = token ? await repo.porSessao(hashToken(token)) : null;
      return u ? { status: 200, corpo: { usuario: publico(u) } } : falha(401, "Sessão não encontrada.");
    },
    async sair(token) {
      if (token) await repo.apagarSessao(hashToken(token));
      return { status: 200, corpo: { mensagem: "Você saiu da conta." } };
    },
  };
}
