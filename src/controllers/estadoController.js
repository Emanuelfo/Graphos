import { validarDados } from "../services/estadoService.js";

export function controladorEstado({ repo }) {
  return {
    async obter(req, res) {
      const estado = await repo.estadoUsuario(req.usuario.id);
      res.json({ dados: estado ? estado.dados : null });
    },
    async salvar(req, res) {
      if (!req.body || !validarDados(req.body.dados))
        return res.status(400).json({ mensagem: "Estado local inválido ou grande demais." });
      await repo.salvarEstadoUsuario(req.usuario.id, req.body.dados);
      res.json({ ok: true });
    },
  };
}
