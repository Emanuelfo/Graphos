# Migração do progresso do estudante

## O navegador isola o `localStorage` por origem
Origem = protocolo + domínio + porta. O progresso do site antigo (`https://graphosweb.netlify.app`) só é visível para páginas dessa mesma origem.

| Onde a nova versão for publicada | O progresso antigo aparece sozinho? |
|---|---|
| No mesmo site do Netlify (mesmo domínio) | **Sim**: usa as mesmas chaves (`graphos.jornada`, `graphos.trilha`, `graphos.projeto`) e o motor migra o formato antigo ao abrir |
| Em outro domínio, subdomínio ou `localhost` | **Não**: é necessário exportar do site antigo e importar na nova versão |

Isto foi conferido no código (as chaves e o uso de `localStorage`, sem cookies nem IndexedDB). Não foi possível verificar, daqui, onde a nova versão será hospedada.

## Segurança dos dados
- A primeira leitura de `graphos.jornada` grava `graphos.jornada.copia` (texto original, nunca sobrescrita).
- Progresso nas versões 1 e 2 também é copiado para `graphos.jornada.v1` / `.v2` (comportamento do motor antigo, mantido).
- A chave `graphos.trilha` (versão ainda mais antiga) é apenas lida.
- Importar sobre progresso existente exige confirmação e guarda `<chave>.antes-da-importacao`.
- O texto importado passa por validação de formato e depois pelo `migrate` + `sanitize` do motor, que descartam o que for incoerente.

## Fluxo de importação (outra origem)
1. Publicar `ferramentas/exportar-progresso.html` no site antigo (mesmo endereço) e abrir; clicar em **Baixar progresso**.
2. Na nova versão: Perfil → Meu Espaço → **Importar progresso** → escolher o arquivo.
Alternativa sem publicar nada, no console do site antigo: `copy(JSON.stringify({app:"graphos",formato:1,dados:Object.fromEntries(["graphos.jornada","graphos.trilha","graphos.projeto"].map(k=>[k,localStorage.getItem(k)]).filter(x=>x[1]!==null))}))` e salvar o texto copiado como `.json`.
