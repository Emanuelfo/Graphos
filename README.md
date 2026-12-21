# Graphos

Laboratório interativo e trilha de aprendizagem de teoria dos grafos. O projeto é um site estático em HTML, CSS e JavaScript, sem backend ou etapa de build.

## Executar

Na raiz do projeto:

```sh
npm install
npm start
npm test
```

O servidor local disponibiliza o conteúdo de `public/` em http://localhost:8080. A porta pode ser alterada pela variável `PORT`.

## Estrutura

- `public/`: site publicado, páginas, estilos e scripts do frontend.
- `docs/`: arquitetura, atividades, migração de progresso e testes.
- `tests/`: testes automatizados; o executor usa `public/` como raiz para preservar os caminhos da aplicação.
- `scripts/`: servidor local e executor dos testes.
- `referencia/site-antigo/`: versão histórica mantida como fonte para migrações futuras.

O código do cliente é separado por responsabilidade em `public/js/nucleo/` (lógica e motor), `public/js/dados/` (conteúdo educacional), `public/js/ui/` (interface das atividades) e `public/js/paginas/` (telas). Os arquivos HTML mantêm suas URLs públicas em `public/paginas/`.

Consulte `docs/arquitetura.md` para detalhes das camadas e `docs/atividades.md` para o inventário das fases.
