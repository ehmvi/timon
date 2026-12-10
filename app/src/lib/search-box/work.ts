/**
 * The work the search box finds, from what the app can already read: the
 * missions list (`/api/ui/missions`) and the tasks of the board
 * (`/api/ui/tasks`). Pure, so the tests read it without a daemon.
 *
 * A work item follows the direction's rule (F2): the task when the mission
 * belongs to one, else the conversation; never a system mission; several
 * missions of one task are one item. A task that never ran has no mission
 * and is an item of its own.
 *
 * What is found is the title, the agent and the project. The text of a
 * conversation is not: that needs an index the daemon does not keep.
 */
import { missionDisplayTitle } from '@/lib/mission-title';
import { chatMissionHref } from '@/lib/chat-island-params';

export type MissionRow = {
  id: string;
  agent_name?: string | null;
  title?: string | null;
  task_title?: string | null;
  mission?: string | null;
  task_id?: string | null;
  origin?: string | null;
  started_at?: number | null;
  last_event_at?: number | null;
};

export type TaskRow = {
  id: string;
  title?: string | null;
  agent_name?: string | null;
  project?: string | null;
  status?: string | null;
  mission_id?: string | null;
  updated_at?: number | null;
  created_at?: number | null;
};

export type WorkItem = {
  /** `task:<id>` or `mission:<id>`. */
  id: string;
  kind: 'task' | 'conversation';
  title: string;
  agent: string;
  project: string | null;
  /** The last sign of life, in milliseconds since the epoch; 0 when unknown. */
  at: number;
  /** Where choosing it goes: the latest mission's chat, else the task's. */
  href: string;
};

/** Seconds or milliseconds, as the rows hold them, to milliseconds. */
function millis(value: number | null | undefined): number {
  if (!value || !Number.isFinite(value)) return 0;
  return value < 1e12 ? value * 1000 : value;
}

export function taskChatHref(taskId: string): string {
  return `/chat?task=${encodeURIComponent(taskId)}`;
}

/**
 * The work items, most recent first. `projectOf` names an agent's project
 * (the agents list knows it, the missions list does not).
 */
export function workItems(
  missions: readonly MissionRow[],
  tasks: readonly TaskRow[],
  { untitled, projectOf }: { untitled: string; projectOf: (agent: string) => string | null },
): WorkItem[] {
  const byId = new Map<string, WorkItem>();
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  for (const mission of missions) {
    if (mission.origin === 'system') continue;
    const at = millis(mission.last_event_at) || millis(mission.started_at);
    const agent = mission.agent_name ?? '';
    if (mission.task_id) {
      const id = `task:${mission.task_id}`;
      const known = byId.get(id);
      // The task's row is the latest of its missions.
      if (known && known.at >= at) continue;
      const task = taskById.get(mission.task_id);
      byId.set(id, {
        id,
        kind: 'task',
        title: (task?.title ?? mission.task_title ?? '').trim() || missionDisplayTitle(mission, untitled),
        agent,
        project: task?.project ?? projectOf(agent),
        at,
        href: chatMissionHref(mission.id),
      });
      continue;
    }
    byId.set(`mission:${mission.id}`, {
      id: `mission:${mission.id}`,
      kind: 'conversation',
      title: missionDisplayTitle(mission, untitled),
      agent,
      project: projectOf(agent),
      at,
      href: chatMissionHref(mission.id),
    });
  }
  for (const task of tasks) {
    const id = `task:${task.id}`;
    if (byId.has(id)) continue;
    const agent = task.agent_name ?? '';
    byId.set(id, {
      id,
      kind: 'task',
      title: (task.title ?? '').trim() || untitled,
      agent,
      project: task.project ?? projectOf(agent),
      at: millis(task.updated_at) || millis(task.created_at),
      href: task.mission_id ? chatMissionHref(task.mission_id) : taskChatHref(task.id),
    });
  }
  return [...byId.values()].sort((a, b) => b.at - a.at);
}
