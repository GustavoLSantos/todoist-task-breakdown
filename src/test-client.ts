import "dotenv/config";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const transport = new StdioClientTransport({
    command: "node",
    args: [path.join(__dirname, "index.js")],
    env: {
      TODOIST_API_TOKEN: process.env.TODOIST_API_TOKEN ?? "",
      PATH: process.env.PATH ?? "",
    },
  });

  const client = new Client({ name: "test-client", version: "1.0.0" });
  await client.connect(transport);

  const tools = await client.listTools();
  console.log(tools.tools.map((t) => t.name));

  const result = await client.callTool({
    name: "breakdown_task_to_todoist",
    arguments: {
      title: "Migrar checkout pra nova arquitetura de componentes",
      subtasks: [
        "Mapear todos os componentes atuais do checkout",
        "Criar os novos componentes isolados com testes",
        "Trocar um fluxo por vez atrás de feature flag",
        "Remover o código antigo depois de validar em produção",
      ],
      dueString: "sexta-feira",
    },
  });
  console.log(result.content);

  await client.close();
}

main().catch(console.error);
