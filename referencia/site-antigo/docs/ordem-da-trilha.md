# Ordem e dependências das fases da Trilha

## Problema

A atividade **Explorar** (atividade 01) continha as fases **1.1–1.4 e 2.1**, mas a 2.1 (Medindo distâncias) exigia a **1.5**,
que pertence à atividade **Peças** (atividade 02). Uma fase da primeira atividade só abria depois de uma fase da segunda.

Além disso, a cadeia tinha dois saltos: a **3.1 exigia a 2.2** (e não a 2.3) e a **4.3 exigia a 4.1** (e não a 4.2). As fases 2.3 e 4.2
eram ramos que nenhuma fase seguinte exigia.

## Causa

A ordem da trilha é definida **só em dados**, em `js/jornada.js` (`PHASES`: ordem do array, `world`, `page` e `requires`); nem HTML nem as
atividades guardam ordem — elas leem `G.jornada.PAGES`. A fase "Cada peça, um grafo" foi **inserida depois** como 1.5, no meio da
atividade Explorar (que antes era contígua: 1.1–1.4 + a distância), e nada obrigava as fases de uma atividade a serem consecutivas.
Os saltos 3.1→2.2 e 4.3→4.1 vinham de quando 2.3 e 4.2 não existiam.

## Correção (lógica, não só numeração)

| Antes | Depois |
|---|---|
| 1.5 = Peças (pecas), 2.1 = Distâncias (explorar) | **1.5 = Distâncias** (explorar, exige 1.4), **2.1 = Peças** (pecas, exige 1.5) |
| 3.1 exige 2.2 | **3.1 exige 2.3** |
| 4.3 exige 4.1 | **4.3 exige 4.2** |

Resultado: cada fase exige exatamente a anterior; nenhuma exige uma posterior; as atividades aparecem em blocos contínuos e na ordem
das atividades. Os mundos continuam existindo (Vila 1.1–1.5, Labirinto 2.1–2.3, Reino 3.1–3.4, Possibilidades 4.1–4.3, Redes 5.1–5.3), com 18 fases.
Os resumos de Vila e Labirinto em `WORLDS` foram ajustados à nova composição. Conteúdo, enunciados, evidências (`needs`) e regras
de cada fase **não mudaram**: só o identificador/posição.

Também foram atualizados: `lab.html` (`data-trail` do Explorador e da Análise), `pesquisa.html` (link da fase de distâncias),
`js/pecas.js` (comentário), os testes e os scripts de `qa/`.

## Progresso já salvo (migração v1 → v2)

`VERSION` passou a 2. Em `load()`, o progresso v1 é migrado por `migrate()` **antes** da validação:

- `done`, `prog` (evidências parciais) e `reviews` trocam as chaves `1.5 ↔ 2.1` — cada fase leva consigo sua data de conclusão, evidências e revisões;
- `ach` (conquistas), `legacy` e a data de cada conquista ficam como estavam;
- bônus de mundo já ganhos são registrados em `keep`, para o XP **não diminuir** mesmo que o mundo (agora com outra composição) ainda não esteja completo;
- a validação aceita, além do pré-requisito atual, o da regra antiga (`legacyRequires`: 2.1→1.4, 3.1→2.2, 4.3→4.1). Assim, quem concluiu a 3.1 sem a 2.3 **mantém** a 3.1. `legacyRequires` nunca desbloqueia nada; só evita descartar progresso legítimo. Progresso adulterado (fase sem nenhuma pré-condição válida) continua sendo descartado;
- uma cópia byte a byte do progresso original é gravada **uma vez** em `graphos.jornada.v1`;
- fases puladas aparecem como **disponíveis** e passam a ser a recomendação ("Continuar") — por exemplo, a 2.3 para quem estava na 3.x.

Efeito para o estudante: quem tinha concluído a Peças (antiga 1.5) mas não as distâncias passa a ter a Peças como 2.1 concluída e a nova 1.5 (distâncias) disponível.

## Como garantir que não volta a quebrar

`tests/jornada.test.mjs` verifica: cadeia única (cada fase exige só a anterior), nenhuma dependência para frente (nem pelo critério antigo),
numeração contínua por mundo, atividades em blocos contínuos e na ordem da trilha, percurso completo desbloqueando uma fase por vez e
a migração (progresso completo, parcial, fases puladas, evidência parcial, cópia do original, idempotência, adulteração).
`tests/e2e/trilha-sequencia.e2e.test.mjs` repete isso no navegador (desktop e celular), incluindo bloqueio real de Troca e Combinatória.
