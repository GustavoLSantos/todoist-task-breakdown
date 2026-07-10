# Changelog

## 2026-07-09 — Teste real do servidor MCP (fora do test-client)

Nenhuma mudança de código foi necessária. Este registro documenta a investigação
do erro relatado e a validação do servidor rodando de verdade via protocolo MCP.

### Erro relatado

```
node index.ts
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../src/todoist.js'
imported from '.../src/index.ts'
```

### Causa raiz

Não é um bug — é a diferença entre rodar a fonte TypeScript direto e rodar o
build. `src/index.ts` importa `./todoist.js` (extensão `.js`), porque o
`tsconfig.json` usa `module`/`moduleResolution: Node16`: o TypeScript exige que
os imports já apontem para o nome do arquivo *compilado*, mesmo dentro do
`.ts` fonte.

Quando você roda `node index.ts` direto dentro de `src/`, o Node 25 usa seu
suporte nativo a TypeScript (type-stripping) para interpretar o `.ts`, mas essa
funcionalidade não faz bundling nem resolve imports para outros arquivos `.ts`
— ele resolve `./todoist.js` literalmente, procura `src/todoist.js`, não
encontra (só existe `src/todoist.ts`) e quebra.

O projeto já tem um passo de build (`npm run build`, via `tsc`) que gera
`build/index.js` e `build/todoist.js` corretamente. O jeito certo de rodar o
servidor é a partir do build, não da fonte.

### Como rodar o servidor de verdade (sem o test-client.js)

```bash
npm run build
npx -y @modelcontextprotocol/inspector --cli node build/index.js --method tools/list
npx -y @modelcontextprotocol/inspector --cli node build/index.js --method tools/call --tool-name list_todoist_projects
```

O [MCP Inspector](https://github.com/modelcontextprotocol/inspector) fala o
protocolo MCP real (handshake `initialize`, `tools/list`, `tools/call` via
JSON-RPC sobre stdio) contra o servidor compilado — diferente do
`test-client.js`, que é um cliente customizado escrito à mão.

### O que foi validado nesta sessão

- `npm run build` compila sem erros.
- `tools/list` real retorna as duas ferramentas (`list_todoist_projects`,
  `breakdown_task_to_todoist`) com os schemas esperados.
- `list_todoist_projects` chamado de verdade retornou os projetos reais da
  conta Todoist (via API real, token do `.env`).
- `breakdown_task_to_todoist` chamado de verdade criou uma tarefa pai +
  2 subtarefas reais no Todoist (IDs `6h4WXVwXwMPHpPw7` e filhos). Validado
  e depois apagado (apagar o pai cascateia e remove os filhos automaticamente
  no Todoist).
