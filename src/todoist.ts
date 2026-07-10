const TODOIST_API_BASE =
  process.env.TODOIST_API_BASE ?? "https://api.todoist.com/api/v1";

interface TodoistTaskResponse {
  id: string;
  content: string;
  project_id: string;
  parent_id: string | null;
}

export interface TodoistTask {
  id: string;
  content: string;
  url: string;
  project_id: string;
  parent_id: string | null;
}

export interface TodoistProject {
  id: string;
  name: string;
  is_favorite: boolean;
}

function getToken(): string {
  const token = process.env.TODOIST_API_TOKEN;
  if (!token) {
    throw new Error(
      "TODOIST_API_TOKEN não está definido. Configure a variável de ambiente com seu token da API do Todoist."
    );
  }
  return token;
}

async function todoistFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${TODOIST_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getToken()}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Todoist API respondeu ${res.status} ${res.statusText} em ${path}: ${body}`
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

interface TodoistPaginated<T> {
  results: T[];
  next_cursor: string | null;
}

export async function listProjects(): Promise<TodoistProject[]> {
  const projects: TodoistProject[] = [];
  let cursor: string | null = null;

  do {
    const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
    const page: TodoistPaginated<TodoistProject> = await todoistFetch<
      TodoistPaginated<TodoistProject>
    >(`/projects${query}`);
    projects.push(...page.results);
    cursor = page.next_cursor;
  } while (cursor);

  return projects;
}

export async function createTask(params: {
  content: string;
  projectId?: string;
  parentId?: string;
  dueString?: string;
  priority?: number;
}): Promise<TodoistTask> {
  const task = await todoistFetch<TodoistTaskResponse>("/tasks", {
    method: "POST",
    body: JSON.stringify({
      content: params.content,
      project_id: params.projectId,
      parent_id: params.parentId,
      due_string: params.dueString,
      priority: params.priority,
    }),
  });

  return { ...task, url: `https://todoist.com/showTask?id=${task.id}` };
}

export async function createTaskWithSubtasks(params: {
  title: string;
  subtasks: string[];
  projectId?: string;
  dueString?: string;
}): Promise<{ parent: TodoistTask; children: TodoistTask[] }> {
  const parent = await createTask({
    content: params.title,
    projectId: params.projectId,
    dueString: params.dueString,
  });

  const children: TodoistTask[] = [];
  for (const subtask of params.subtasks) {
    const child = await createTask({
      content: subtask,
      projectId: params.projectId,
      parentId: parent.id,
    });
    children.push(child);
  }

  return { parent, children };
}