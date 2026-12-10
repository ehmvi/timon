'use client';

/**
 * Agents, projects and work, read when the search box opens, from the routes
 * the pages already read (`/api/ui/agents`, `/api/ui/projects`,
 * `/api/ui/missions`, `/api/ui/tasks`). No index of its own and no new route:
 * a typed query also asks the board's own search of finished tasks
 * (`done_q`), which reaches tasks older than the list's window.
 */
import { useEffect, useMemo, useState } from 'react';
import { t } from '@/lib/i18n';
import type { SearchItem } from '@/lib/search-box/rank';
import { workItems, type MissionRow, type TaskRow, type WorkItem } from '@/lib/search-box/work';

export type AgentItem = SearchItem & { name: string };
export type ProjectItem = SearchItem & { slug: string };
export type WorkSearchItem = SearchItem & { href: string; work: WorkItem };

type RawAgent = { name: string; project?: string | null; role?: string | null; ephemeral?: boolean };
type RawProject = { slug: string; name?: string | null };

/** Missions read at once: the chat rail's page size. */
const MISSIONS_LIMIT = 200;
/** Finished tasks read at once; a typed query asks for more. */
const DONE_TASKS = 50;
/** Wait after the last key before asking the daemon. */
const TYPED_DELAY_MS = 250;

async function readJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    return res.ok ? await res.json() as T : null;
  } catch {
    return null;
  }
}

export function useSearchSources(open: boolean, query: string): {
  agents: AgentItem[];
  projects: ProjectItem[];
  work: WorkSearchItem[];
} {
  const [agents, setAgents] = useState<RawAgent[]>([]);
  const [projects, setProjects] = useState<RawProject[]>([]);
  const [missions, setMissions] = useState<MissionRow[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [foundTasks, setFoundTasks] = useState<TaskRow[]>([]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    void Promise.all([
      readJson<{ agents?: RawAgent[] }>('/api/ui/agents'),
      readJson<{ projects?: RawProject[] }>('/api/ui/projects'),
      readJson<{ missions?: MissionRow[] }>(`/api/ui/missions?limit=${MISSIONS_LIMIT}`),
      readJson<{ tasks?: TaskRow[] }>(`/api/ui/tasks?done_limit=${DONE_TASKS}`),
    ]).then(([a, p, m, k]) => {
      if (!alive) return;
      // A read that failed keeps what the box held: it lists less, never wrong.
      if (a) setAgents((a.agents ?? []).filter((agent) => !agent.ephemeral));
      if (p) setProjects(p.projects ?? []);
      if (m) setMissions(m.missions ?? []);
      if (k) setTasks(k.tasks ?? []);
    });
    return () => { alive = false; };
  }, [open]);

  const typed = query.trim();
  useEffect(() => {
    if (!open || typed.length < 2) { setFoundTasks([]); return; }
    let alive = true;
    const timer = setTimeout(() => {
      void readJson<{ tasks?: TaskRow[] }>(`/api/ui/tasks?done_limit=${DONE_TASKS}&done_q=${encodeURIComponent(typed)}`)
        .then((k) => { if (alive && k) setFoundTasks(k.tasks ?? []); });
    }, TYPED_DELAY_MS);
    return () => { alive = false; clearTimeout(timer); };
  }, [open, typed]);

  return useMemo(() => {
    const projectName = new Map(projects.map((p) => [p.slug, p.name || p.slug]));
    const agentProject = new Map(agents.map((a) => [a.name, a.project ?? null]));
    const allTasks = new Map([...tasks, ...foundTasks].map((task) => [task.id, task]));
    const items = workItems(missions, [...allTasks.values()], {
      untitled: t('searchBox.untitled'),
      projectOf: (agent) => agentProject.get(agent) ?? null,
    });
    // The daemon filters finished tasks only; the others come back whatever the query.
    const found = new Set(foundTasks.filter((task) => task.status === 'DONE').map((task) => `task:${task.id}`));
    return {
      agents: agents.map((agent) => ({
        id: `agent:${agent.name}`,
        kind: 'agent' as const,
        label: agent.name,
        where: (agent.project && projectName.get(agent.project)) || agent.project || t('searchBox.where.agent'),
        keywords: [agent.role ?? ''],
        name: agent.name,
      })),
      projects: projects.map((project) => ({
        id: `project:${project.slug}`,
        kind: 'project' as const,
        label: project.name || project.slug,
        where: t('searchBox.where.project'),
        keywords: [project.slug],
        slug: project.slug,
      })),
      work: items.map((item) => {
        const project = item.project ? projectName.get(item.project) ?? item.project : null;
        return {
          id: `work:${item.id}`,
          kind: 'work' as const,
          label: item.title,
          where: t(item.kind === 'task' ? 'searchBox.where.task' : 'searchBox.where.conversation', { agent: item.agent }),
          keywords: [item.agent, project ?? ''],
          // Found by the daemon's search of finished tasks, by its description too.
          floor: found.has(item.id) ? 1 : undefined,
          href: item.href,
          work: item,
        };
      }),
    };
  }, [agents, projects, missions, tasks, foundTasks]);
}
