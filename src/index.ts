#!/usr/bin/env node
import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createTaskWithSubtasks, listProjects } from "./todoist.js";

const server = new McpServer({
    name: "todoist-task-breakdown",
    version: "1.0.0",
});

server.registerTool(
    "list_todoist_projects",
    {
        title: "Listar projetos do Todoist",
        description:
            "Lista os projetos existentes no Todoist do usuário, com id e nome. Use antes de criar tarefas se precisar saber em qual projeto colocar.",
        inputSchema: {},
    },
    async () => {
        const projects = await listProjects();
        return {
            content: [{ type: "text", text: JSON.stringify(projects, null, 2) }],
        };
    }
);

server.registerTool(
    "breakdown_task_to_todoist",
    {
        title: "Quebrar tarefa grande em subtarefas no Todoist",
        description:
            "Recebe uma tarefa grande e sua lista de subtarefas já quebradas (pense em passos pequenos e concretos, cada um levando no máximo 15-30 minutos) e cria no Todoist: uma tarefa pai e cada subtarefa como filha dela. Ideal para tarefas que dão trava de início, e são facilitadas através da divisão em etapas.",
        inputSchema: {
            title: z
                .string()
                .describe("O título da tarefa grande, vira a tarefa pai no Todoist"),
            subtasks: z
                .array(z.string())
                .min(1)
                .describe(
                    "Lista de subtarefas pequenas e acionáveis, na ordem em que devem ser feitas"
                ),
            projectId: z
                .string()
                .optional()
                .describe(
                    "Id do projeto do Todoist onde a tarefa deve entrar. Se omitido, usa o projeto padrão (Inbox)."
                ),
            dueString: z
                .string()
                .optional()
                .describe(
                    "Data/prazo da tarefa pai em linguagem natural, ex: 'hoje', 'amanhã 18h', 'sexta-feira'"
                ),
        },
    },
    async ({ title, subtasks, projectId, dueString }) => {
        const result = await createTaskWithSubtasks({
            title,
            subtasks,
            projectId,
            dueString,
        });

        const summary = [
            `Tarefa criada: "${result.parent.content}" (${result.parent.url})`,
            `${result.children.length} subtarefa(s):`,
            ...result.children.map((c) => `  - ${c.content} (${c.url})`),
        ].join("\n");

        return { content: [{ type: "text", text: summary }] };
    }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Todoist task-breakdown MCP server rodando via stdio");
}

main().catch((err) => {
  console.error("Erro fatal no servidor MCP:", err);
  process.exit(1);
});