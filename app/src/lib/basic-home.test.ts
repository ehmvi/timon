import assert from 'node:assert/strict';
import test from 'node:test';
import { arrangeHorizonStage, greetingPeriod, horizonStateOf, recentConversations, stageLabelParts } from './basic-home';
import type { ActiveAgent } from './agent-state';

type Active = Pick<ActiveAgent, 'state' | 'liveness'>;

const names = (list: { name: string }[]) => list.map((agent) => agent.name);
const agents = (...list: string[]) => list.map((name) => ({ name }));

test('the greeting follows the hour', () => {
  assert.equal(greetingPeriod(5), 'morning');
  assert.equal(greetingPeriod(11), 'morning');
  assert.equal(greetingPeriod(12), 'afternoon');
  assert.equal(greetingPeriod(17), 'afternoon');
  assert.equal(greetingPeriod(18), 'evening');
  assert.equal(greetingPeriod(23), 'evening');
  assert.equal(greetingPeriod(0), 'evening');
  assert.equal(greetingPeriod(4), 'evening');
});

test('the feed state reads as the Home says it', () => {
  assert.equal(horizonStateOf(undefined), 'idle');
  assert.equal(horizonStateOf({ state: 'needs_action' }), 'waiting');
  assert.equal(horizonStateOf({ state: 'thinking' }), 'working');
  assert.equal(horizonStateOf({ state: 'idle', liveness: 'interrupted' }), 'blocked');
  assert.equal(horizonStateOf({ state: 'done' }), 'idle');
});

test('no agent: an empty stage', () => {
  assert.deepEqual(arrangeHorizonStage([], new Map()), { featured: [], heroIndex: -1, hero: null, bench: [] });
});

test('the agent waiting for the person stands in the middle of five, the others flank it', () => {
  const active = new Map<string, Active>([
    ['e', { state: 'needs_action' }],
    ['c', { state: 'thinking' }],
    ['f', { state: 'idle', liveness: 'interrupted' }],
  ]);
  const stage = arrangeHorizonStage([...agents('a', 'b', 'c', 'd', 'e', 'f'), { name: 'm', main: true }], active);
  // Ranked: e (waiting), f (blocked), c (working), m (main), a, then b and d.
  assert.equal(stage.hero?.name, 'e');
  assert.equal(stage.heroIndex, 2);
  assert.deepEqual(names(stage.featured), ['c', 'f', 'e', 'm', 'a']);
  assert.deepEqual(names(stage.bench), ['b', 'd']);
});

test('ephemeral agents never stand on the stage', () => {
  const stage = arrangeHorizonStage([{ name: 'tmp', ephemeral: true }, { name: 'a' }], new Map());
  assert.deepEqual(names(stage.featured), ['a']);
});

test('a calm team: the picked agent, else the main one, else the first is the hero', () => {
  const list = [...agents('a', 'b'), { name: 'm', main: true }];
  assert.equal(arrangeHorizonStage(list, new Map()).hero?.name, 'm');
  assert.equal(arrangeHorizonStage(list, new Map(), 'b').hero?.name, 'b');
  assert.equal(arrangeHorizonStage(agents('a', 'b'), new Map()).hero?.name, 'a');
  // An agent waiting for the person keeps the middle over the picked one.
  const waiting = new Map<string, Active>([['a', { state: 'needs_action' }]]);
  assert.equal(arrangeHorizonStage(list, waiting, 'b').hero?.name, 'a');
});

test('the slots for one to four agents', () => {
  const none = new Map<string, Active>();
  const one = arrangeHorizonStage(agents('a'), none);
  assert.deepEqual([names(one.featured), one.heroIndex], [['a'], 0]);
  const two = arrangeHorizonStage(agents('a', 'b'), none);
  assert.deepEqual([names(two.featured), two.heroIndex], [['a', 'b'], 0]);
  const three = arrangeHorizonStage(agents('a', 'b', 'c'), none);
  assert.deepEqual([names(three.featured), three.heroIndex], [['b', 'a', 'c'], 1]);
  const four = arrangeHorizonStage(agents('a', 'b', 'c', 'd'), none);
  assert.deepEqual([names(four.featured), four.heroIndex], [['b', 'a', 'c', 'd'], 1]);
});

test('a picked agent from the bench comes up to the middle', () => {
  const stage = arrangeHorizonStage(agents('a', 'b', 'c', 'd', 'e', 'f', 'g'), new Map(), 'g');
  assert.equal(stage.featured[stage.heroIndex]?.name, 'g');
  assert.equal(stage.bench.some((agent) => agent.name === 'g'), false);
  assert.equal(stage.featured.length + stage.bench.length, 7);
});

test('resume: the latest conversations, never a system one, each once', () => {
  const rows = [
    { id: 'old', agent_name: 'a', title: 'Old', started_at: 100 },
    { id: 'sys', agent_name: 'a', title: 'System', origin: 'system', last_event_at: 900 },
    { id: 'new', agent_name: 'b', title: 'New', last_event_at: 800, pending_action_at: 1 },
    { id: 'mid', agent_name: 'c', mission: 'First line\nsecond', updated_at: 500, turn_active: true },
    { id: 'new', agent_name: 'b', title: 'New', last_event_at: 800 },
    { id: 'orphan', agent_name: null, title: 'No agent', last_event_at: 1000 },
    { id: 'ms', agent_name: 'd', title: 'Created', created_at: 300 },
  ];
  assert.deepEqual(recentConversations(rows), [
    { id: 'new', agent: 'b', title: 'New', state: 'needs_action' },
    { id: 'mid', agent: 'c', title: 'First line', state: 'thinking' },
    { id: 'ms', agent: 'd', title: 'Created', state: 'idle' },
  ]);
  assert.equal(recentConversations(rows, 1).length, 1);
  assert.deepEqual(recentConversations([{ id: 'x', agent_name: 'a' }], 3, 'Untitled')[0]?.title, 'Untitled');
});

test('a project.role label splits on the horizon, so two agents of one project never read alike', () => {
  assert.deepEqual(stageLabelParts('timon-demo.coder'), { scope: 'timon-demo', name: 'coder' });
  assert.deepEqual(stageLabelParts('timon-demo.researcher'), { scope: 'timon-demo', name: 'researcher' });
  assert.deepEqual(stageLabelParts('a.b.c'), { scope: 'a.b', name: 'c' });
  for (const label of ['Writer', 'Dr. Watson', '.hidden', 'trailing.', '_main']) {
    assert.deepEqual(stageLabelParts(label), { scope: null, name: label }, label);
  }
});
