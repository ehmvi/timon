/**
 * The Basic Home (charter, `06-ecrans.md`, "Accueil"): which agents stand on
 * the horizon, which one stands in the middle, and which conversations the
 * "Resume" row offers. Pure, so the tests read it without a daemon.
 */
import { missionActivity, type MissionActivity } from '@/lib/mission-activity';
import { missionDisplayTitle } from '@/lib/mission-title';
import type { ActiveAgent } from '@/lib/agent-state';
import type { MissionRow } from '@/lib/search-box/work';

export type GreetingPeriod = 'morning' | 'afternoon' | 'evening';

/** The part of the day an hour (0..23) greets: 5..11, 12..17, then evening. */
export function greetingPeriod(hour: number): GreetingPeriod {
  if (hour >= 5 && hour <= 11) return 'morning';
  if (hour >= 12 && hour <= 17) return 'afternoon';
  return 'evening';
}

/** What an agent on the stage is doing, as the Home says it. */
export type HorizonState = 'waiting' | 'blocked' | 'working' | 'idle';

export type HorizonAgentSource = { name: string; main?: boolean; ephemeral?: boolean };

export type HorizonAgent = { name: string; state: HorizonState; main: boolean };

export type HorizonStage = {
  /** Left to right, the hero at `heroIndex`. */
  featured: HorizonAgent[];
  /** -1 when there is no agent. */
  heroIndex: number;
  hero: HorizonAgent | null;
  /** The agents past the five on the horizon, by urgency. */
  bench: HorizonAgent[];
};

/** How many agents stand on the horizon; the others wait on the bench. */
export const HORIZON_SIZE = 5;

/** The state the active-agents feed gives an agent; a mission that was cut is blocked. */
export function horizonStateOf(active: Pick<ActiveAgent, 'state' | 'liveness'> | undefined): HorizonState {
  if (!active) return 'idle';
  if (active.state === 'needs_action') return 'waiting';
  if (active.liveness === 'interrupted') return 'blocked';
  if (active.state === 'thinking') return 'working';
  return 'idle';
}

function urgency(agent: HorizonAgent): number {
  switch (agent.state) {
    case 'waiting': return 0;
    case 'blocked': return 1;
    case 'working': return 2;
    default: return agent.main ? 3 : 4;
  }
}

/** Where each rank (0 = hero) stands, left to right, for 1 to 5 agents. */
const SLOTS: Record<number, readonly number[]> = {
  1: [0],
  2: [0, 1],
  3: [1, 0, 2],
  4: [1, 0, 2, 3],
  5: [2, 1, 0, 3, 4],
};

/**
 * The stage: configured agents (never an ephemeral one) ranked by urgency, the
 * hero in the middle. The hero is the most urgent agent that waits or is
 * blocked, else the one the person picked, else the main agent, else the first.
 */
export function arrangeHorizonStage(
  agents: readonly HorizonAgentSource[],
  activeByName: ReadonlyMap<string, Pick<ActiveAgent, 'state' | 'liveness'>>,
  selectedName?: string | null,
): HorizonStage {
  const ranked = agents
    .filter((agent) => !agent.ephemeral)
    .map((agent, index) => ({
      agent: { name: agent.name, state: horizonStateOf(activeByName.get(agent.name)), main: agent.main === true },
      index,
    }))
    .sort((a, b) => urgency(a.agent) - urgency(b.agent) || a.index - b.index)
    .map(({ agent }) => agent);
  if (ranked.length === 0) return { featured: [], heroIndex: -1, hero: null, bench: [] };

  const hero = ranked.find((agent) => agent.state === 'waiting' || agent.state === 'blocked')
    ?? (selectedName ? ranked.find((agent) => agent.name === selectedName) : undefined)
    ?? ranked.find((agent) => agent.main)
    ?? ranked[0]!;
  const byRank = [hero, ...ranked.filter((agent) => agent !== hero)];
  const top = byRank.slice(0, HORIZON_SIZE);
  const slots = SLOTS[top.length]!;
  const featured = slots.map((rank) => top[rank]!);
  return { featured, heroIndex: featured.indexOf(hero), hero, bench: byRank.slice(HORIZON_SIZE) };
}

export type RecentMissionRow = MissionRow & {
  updated_at?: number | null;
  created_at?: number | null;
  running?: boolean;
  turn_active?: boolean;
  pending_action_at?: number | null;
};

export type RecentConversation = { id: string; agent: string; title: string; state: MissionActivity };

/** Seconds or milliseconds, as the rows hold them, to milliseconds. */
function millis(value: number | null | undefined): number {
  if (!value || !Number.isFinite(value)) return 0;
  return value < 1e12 ? value * 1000 : value;
}

function lastActivity(row: RecentMissionRow): number {
  return millis(row.last_event_at) || millis(row.updated_at) || millis(row.started_at) || millis(row.created_at);
}

/**
 * The conversations "Resume" offers, most recent first: never a system
 * mission (the search box's rule, `lib/search-box/work.ts`), never one
 * without an agent to open it with.
 */
export function recentConversations(missions: readonly RecentMissionRow[], limit = 3, untitled = ''): RecentConversation[] {
  const seen = new Set<string>();
  const out: RecentConversation[] = [];
  const sorted = missions
    .filter((row) => row.origin !== 'system' && row.agent_name)
    .map((row, index) => ({ row, index, at: lastActivity(row) }))
    .sort((a, b) => b.at - a.at || a.index - b.index);
  for (const { row } of sorted) {
    if (out.length >= limit) break;
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    out.push({ id: row.id, agent: row.agent_name ?? '', title: missionDisplayTitle(row, untitled), state: missionActivity(row) });
  }
  return out;
}

/**
 * An agent's label as the horizon writes it: `project.role` names (what an
 * identifier without a display name looks like) on two lines, the project
 * small above the role. Cut to one narrow line, `timon-demo.coder` and
 * `timon-demo.researcher` both read `timon-dem…`. A label with a space is a
 * name a person wrote, and stays whole.
 */
export function stageLabelParts(label: string): { scope: string | null; name: string } {
  const dot = label.lastIndexOf('.');
  if (/\s/.test(label) || dot <= 0 || dot === label.length - 1) return { scope: null, name: label };
  return { scope: label.slice(0, dot), name: label.slice(dot + 1) };
}
