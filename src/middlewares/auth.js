import { hashToken, lerToken } from "../services/session.js";

/* Exige sessão válida e preenche req.usuario. */
export const exigirSessao = ({ config, repo }) => async (req, res, next) => {
  const token = lerToken(req, config.cookie.nome);
  const usuario = token ? await repo.porSessao(hashToken(token)) : null;
  if (!usuario) return res.status(401).json({ mensagem: "Sessão não encontrada." });
  req.usuario = usuario;
  next();
};
