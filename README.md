# todoist-task-breakdown-mcp

Servidor [MCP](https://modelcontextprotocol.io) que conecta o [Todoist](https://todoist.com) a assistentes de IA como o Claude. Ele existe para resolver um problema específico: quando uma tarefa é grande demais e dá "trava de início", o assistente pode quebrá-la em passos pequenos e concretos e já criar tudo organizado no Todoist (uma tarefa pai + subtarefas filhas).

## O que ele faz

Expõe duas ferramentas (tools) MCP:

| Ferramenta | O que faz |
| --- | --- |
| `list_todoist_projects` | Lista os projetos existentes na sua conta do Todoist (id e nome), útil para o assistente saber onde criar tarefas. |
| `breakdown_task_to_todoist` | Recebe um título de tarefa grande + uma lista de subtarefas e cria no Todoist: a tarefa pai e cada subtarefa como filha dela. Aceita projeto (`projectId`) e prazo em linguagem natural (`dueString`, ex: "amanhã 18h") opcionais. |

## Pré-requisitos

- [Node.js](https://nodejs.org) 18 ou superior
- Uma conta no [Todoist](https://todoist.com)
- Um token de API do Todoist: em **Configurações → Integrações → Developer**, copie o campo "API token"

## Instalação

```bash
git clone https://github.com/GustavoLSantos/todoist-task-breakdown.git
cd todoist-task-breakdown
npm install
```

Crie o arquivo `.env` a partir do exemplo e cole seu token:

```bash
cp .env.example .env
```

```env
TODOIST_API_TOKEN=seu_token_da_api_do_todoist_aqui
```

> O `.env` está no `.gitignore` — nunca é enviado ao repositório. Trate seu token como uma senha: quem tiver acesso a ele consegue ler e modificar suas tarefas no Todoist.

Compile o projeto (TypeScript → JavaScript):

```bash
npm run build
```

Isso gera a pasta `build/`, que é o que roda de verdade — o servidor **não** deve ser executado a partir dos arquivos `.ts` em `src/`.

## Testando localmente

### Opção 1 — MCP Inspector (recomendado)

Fala o protocolo MCP real contra o servidor compilado:

```bash
npx -y @modelcontextprotocol/inspector --cli node build/index.js --method tools/list
npx -y @modelcontextprotocol/inspector --cli node build/index.js --method tools/call --tool-name list_todoist_projects
```

Também dá para abrir o Inspector em modo interativo (interface web) sem o `--cli`:

```bash
npx -y @modelcontextprotocol/inspector node build/index.js
```

### Opção 2 — cliente de teste manual

O repositório inclui um cliente MCP simples (`src/test-client.ts`) que lista as ferramentas e chama `breakdown_task_to_todoist` com um exemplo fixo — útil para validar rápido, mas cria uma tarefa de verdade na sua conta.

```bash
npm run test:manual
```

## Rodando dentro de um assistente

Este é um servidor MCP local via **stdio** — o assistente inicia o processo `node build/index.js` sozinho, então rode `npm run build` antes de configurar.

### Claude Desktop

Abra (ou crie) o arquivo de configuração:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

Adicione uma entrada em `mcpServers` (ajuste os caminhos absolutos para o seu ambiente):

```json
{
  "mcpServers": {
    "todoist-task-breakdown": {
      "command": "node",
      "args": ["/caminho/absoluto/para/todoist-task-breakdown/build/index.js"],
      "env": {
        "TODOIST_API_TOKEN": "seu_token_aqui"
      }
    }
  }
}
```

Feche o Claude Desktop completamente (Cmd+Q / sair, não só fechar a janela) e reabra. O servidor deve aparecer na lista de ferramentas/conectores da conversa.

### Claude Code

```bash
claude mcp add todoist-task-breakdown \
  --env TODOIST_API_TOKEN=seu_token_aqui \
  -- node /caminho/absoluto/para/todoist-task-breakdown/build/index.js
```

## Estrutura do projeto

```
src/
  index.ts        # servidor MCP: registra as tools e sobe o transporte stdio
  todoist.ts       # cliente da API REST do Todoist (fetch, tipos, paginação)
  test-client.ts   # cliente MCP de exemplo para testes manuais
build/              # saída compilada (gerada por `npm run build`, não versionada)
```

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `TODOIST_API_TOKEN` | Sim | Token pessoal da API do Todoist |
| `TODOIST_API_BASE` | Não | Sobrescreve a URL base da API (padrão: `https://api.todoist.com/api/v1`) |

## Licença

ISC
