# Arquitetura do Graphos (nova versão)

Três camadas, que não se misturam:

| Camada | Pasta | O que contém | Pode tocar no DOM? |
|---|---|---|---|
| Lógica matemática e motor | `public/js/nucleo/` | Grafo, regras das peças, análise, busca de soluções, Guarini, combinatória, motor da jornada (XP, desbloqueio, migração) e importação do progresso | Não (exceto eventos de aviso) |
| Dados educacionais | `public/js/dados/` | 8 seções e 54 fases, conquistas, lições (105 etapas), exemplos, níveis, presets, apresentação da trilha | Não |
| Interface | `public/js/paginas/`, `public/js/componentes.js`, `public/css/`, `public/paginas/` | Montagem das telas, navegação, janelas | Sim |

O projeto é um frontend estático: `public/` é a raiz de publicação e contém somente os arquivos servidos ao navegador. Testes, documentação, scripts de desenvolvimento e a versão histórica ficam na raiz do projeto. Não há backend nem etapa de build.

Namespace único `window.Graphos` (como no site antigo). Ordem de carga em cada página: `public/js/icones.js` → `public/js/dados/modulos.js` → `public/js/componentes.js` → `public/js/dados/jornada.js` → `public/js/nucleo/jornada.js` → dados de apresentação → script da página.

## Fluxo da trilha
`public/js/dados/jornada.js` (fases) → `public/js/nucleo/jornada.js` (estado, XP, desbloqueio, `localStorage`) → `public/js/paginas/home.js` (desenha). A interface nunca calcula XP nem desbloqueio; só consulta `Graphos.jornada` (`status`, `next`, `have`, `summary`…).

## Preparação para a Comunidade (futuro)
A estrutura de páginas já existe. Para publicar grafos, desafios, experimentos e descobertas sem reescrever o resto:
1. Tudo o que um estudante cria é serializável (o projeto da bancada `graphos.projeto` já é JSON puro).
2. Quando houver contas, a publicação passa por um único "repositório" com a interface `listar(tipo)`, `obter(id)`, `publicar(tipo, conteúdo)`, `reagir(id)`. A implementação inicial pode ser local; a futura, uma API. Páginas e componentes só falam com essa interface.
3. Ranking e Comunidade dependem do mesmo requisito: identidade de usuário e dados compartilhados. Até lá, ficam como espaços reservados.

## Estado das migrações
Concluído: núcleo matemático, motor e dados da jornada, trilha visual (54 fases), **as 54 fases jogáveis** (ver `atividades.md`), Missões (conquistas), Meu Espaço (progresso, exportar/importar) e ferramentas livres ligadas ao Laboratório.
Pendente: bancada de 6 etapas (Estrutura, Regras, Grafo, Geometria, Análise, Solução), Pesquisa e Sobre. O código de interface original dessas partes está em `referencia/site-antigo/` e é a fonte da migração.
