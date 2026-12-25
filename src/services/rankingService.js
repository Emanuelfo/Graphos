/* Regras do ranking. Reaproveita o catálogo e as regras do próprio site: são scripts de navegador
   que, sem window/localStorage, apenas se registram em globalThis. A ordem dos imports importa. */
import "../../public/js/dados/jornada.js";
import "../../public/js/nucleo/jornada.js";
import "../../public/js/nucleo/atividade.js";

const J = globalThis.GraphosJornada, A = globalThis.GraphosAtividade;
export const TOPO = 50;
const PRIMEIRO_DIA = "2026-01-01";
const FORMATO = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
export const diaBrasilia = (quando) => FORMATO.format(quando);

const ler = (texto) => { try { return JSON.parse(texto); } catch { return null; } };
const diaValido = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && A.somar(d, 0) === d;

/* Fases e sequência de dias a partir do snapshot enviado pelo navegador (dado não confiável). */
export function resumir(dados, agora = new Date()) {
  let done = {};
  try { done = J.sanitize(J.migrate(ler(dados?.["graphos.jornada"]))).done; } catch { /* malformado: zero */ }

  const amanha = A.somar(diaBrasilia(agora), 1); /* folga para fusos à frente de Brasília */
  const dias = new Set();
  const incluir = (d) => { if (diaValido(d) && d >= PRIMEIRO_DIA && d <= amanha) dias.add(d); };
  const atividade = ler(dados?.["graphos.atividade"]);
  if (atividade?.v === 1 && Array.isArray(atividade.dias)) atividade.dias.slice(-5000).forEach(incluir);
  for (const f of Object.values(done))
    if (!f.legacy && f.at > 86400000 && f.at < 8.64e15) incluir(diaBrasilia(new Date(f.at)));

  const ultimo_dia = [...dias].sort().at(-1) ?? null;
  return { fases: Object.keys(done).length, ofensiva: ultimo_dia ? A.calcular(dias, ultimo_dia).atual : 0, ultimo_dia };
}

/* Recalcula só quem mudou desde a última consulta (na primeira, todas as contas com progresso). */
export async function atualizar(repo, agora = new Date()) {
  let depois = 0;
  for (;;) {
    const lote = await repo.estadosDesatualizados(depois, 50);
    if (!lote.length) return;
    for (const e of lote) {
      await repo.salvarRanking({ usuario_id: e.usuario_id, ...resumir(e.dados, agora), base: e.base });
      depois = e.usuario_id;
    }
  }
}

/* Ordem: mais fases; maior ofensiva atual; conta mais antiga (id menor, único).
   Só os campos exibidos saem daqui. */
export function classificar(linhas, meuId, agora = new Date()) {
  const ontem = A.somar(diaBrasilia(agora), -1);
  const ordenadas = linhas
    .filter((l) => l.fases > 0)
    .map((l) => ({ ...l, ofensiva: l.ultimo_dia && l.ultimo_dia >= ontem ? l.ofensiva : 0 }))
    .sort((a, b) => b.fases - a.fases || b.ofensiva - a.ofensiva || Number(a.usuario_id) - Number(b.usuario_id));
  const publico = (l, i) => ({
    posicao: i + 1, usuario: l.usuario, fases: l.fases, ofensiva: l.ofensiva,
    voce: meuId != null && String(l.usuario_id) === String(meuId),
  });
  const todos = ordenadas.map(publico);
  return { top: todos.slice(0, TOPO), voce: todos.find((l) => l.voce) ?? null };
}
