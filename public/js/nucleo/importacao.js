/* Graphos / importação e exportação do progresso.
   Contexto: o localStorage pertence a uma ORIGEM (protocolo + domínio + porta). A versão nova só enxerga o progresso
   antigo se for publicada na mesma origem (por exemplo, no mesmo site do Netlify). Em outra origem (localhost, outro
   domínio) o navegador isola os dados, e o progresso precisa ser exportado do site antigo e importado aqui.

   Regras de segurança:
   1. Nada é apagado: antes de gravar, o que existe nas chaves envolvidas é copiado para "<chave>.antes-da-importacao".
   2. O texto importado só entra depois de validado (formato do envelope e JSON de cada chave).
   3. Quem lê o dado importado é o próprio motor da jornada (migrate + sanitize), que descarta o que for incoerente.
   4. Importar sobre um progresso já existente exige confirmação explícita (`substituir: true`). */
(function (root) {
  const APP = "graphos";
  /* Chaves do site antigo que fazem parte do progresso do estudante. As preferências visuais ficam de fora. */
  const CHAVES = ["graphos.jornada", "graphos.trilha", "graphos.projeto"];
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

  /* Lê as chaves do armazenamento e monta o envelope de exportação (texto JSON). */
  function exportar(io, agora) {
    const dados = {};
    CHAVES.forEach((k) => { const t = io.read(k); if (t !== null && t !== undefined) dados[k] = t; });
    return JSON.stringify({ app: APP, formato: 1, exportadoEm: agora || Date.now(), dados }, null, 2);
  }

  /* Valida o texto importado. Devolve { ok, erro?, dados? }. Não grava nada. */
  function validar(texto) {
    let env;
    try { env = JSON.parse(texto); } catch (e) { return { ok: false, erro: "O arquivo não é um JSON válido." }; }
    if (!isObj(env) || env.app !== APP || env.formato !== 1 || !isObj(env.dados))
      return { ok: false, erro: "Este arquivo não é uma exportação de progresso do Graphos." };
    const dados = {};
    for (const k of Object.keys(env.dados)) {
      if (!CHAVES.includes(k)) continue; /* chaves desconhecidas são ignoradas */
      const t = env.dados[k];
      if (typeof t !== "string") return { ok: false, erro: `O conteúdo de ${k} está em formato inesperado.` };
      try { JSON.parse(t); } catch (e) { return { ok: false, erro: `O conteúdo de ${k} está corrompido.` }; }
      dados[k] = t;
    }
    if (!dados["graphos.jornada"] && !dados["graphos.trilha"])
      return { ok: false, erro: "A exportação não contém progresso da trilha." };
    return { ok: true, dados };
  }

  /* Há progresso gravado hoje? (qualquer fase concluída ou evidência parcial na jornada atual) */
  function temProgresso(io) {
    try {
      const j = JSON.parse(io.read("graphos.jornada"));
      return !!(isObj(j) && ((isObj(j.done) && Object.keys(j.done).length) || (isObj(j.prog) && Object.keys(j.prog).length)));
    } catch (e) { return false; }
  }

  /* Importa. Devolve { ok, erro?, copias: [chaves guardadas], precisaConfirmar? }. */
  function importar(io, texto, opcoes) {
    const v = validar(texto);
    if (!v.ok) return v;
    const substituir = !!(opcoes && opcoes.substituir);
    if (temProgresso(io) && !substituir) return { ok: false, precisaConfirmar: true, erro: "Já existe progresso neste navegador." };
    const copias = [];
    for (const k of Object.keys(v.dados)) {
      const atual = io.read(k);
      if (atual !== null && atual !== undefined) {
        const bk = k + ".antes-da-importacao";
        if (io.read(bk) === null) { io.write(bk, atual); copias.push(bk); } /* a primeira cópia nunca é sobrescrita */
      }
    }
    for (const k of Object.keys(v.dados)) {
      if (!io.write(k, v.dados[k])) return { ok: false, erro: "Não foi possível gravar neste navegador (armazenamento indisponível).", copias };
    }
    return { ok: true, copias };
  }

  root.GraphosImportacao = { APP, CHAVES, exportar, validar, temProgresso, importar };
})(typeof window !== "undefined" ? window : globalThis);
