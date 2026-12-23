/* Regras do snapshot de progresso. CHAVES deve ser igual à lista de public/js/nucleo/conta.js. */
export const CHAVES = new Set([
  "graphos.jornada",
  "graphos.trilha",
  "graphos.projeto",
  "graphos.atividade",
  "graphos.carteira",
  "graphos.config",
  "graphos.missoes",
  "graphos.cavalo",
]);
const MAX_BYTES = 240 * 1024;
export function validarDados(dados) {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return false;
  const entradas = Object.entries(dados);
  if (entradas.length > CHAVES.size || entradas.some(([chave, valor]) =>
    !CHAVES.has(chave) || typeof valor !== "string")) return false;
  return Buffer.byteLength(JSON.stringify(dados), "utf8") <= MAX_BYTES;
}

