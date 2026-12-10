/**
 * The work the search box finds follows the direction's rule (F2): the task
 * when a mission belongs to one, else the conversation, never a system
 * mission, several missions of one task one item.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { workItems } from './work';

const options = { untitled: 'Untitled conversation', projectOf: (agent: string) => (agent === 'ada' ? 'site' : null) };

test('missions of one task are one item, opened on the latest; a system mission is left out', () => {
  const items = workItems([
    { id: 'm1', agent_name: 'ada', task_id: 't1', task_title: 'Fix the login', started_at: 100 },
    { id: 'm2', agent_name: 'ada', task_id: 't1', task_title: 'Fix the login', started_at: 300 },
    { id: 'm3', agent_name: 'kant', title: 'Talk about Hume', started_at: 200 },
    { id: 'm4', agent_name: 'kant', origin: 'system', title: 'Librarian', started_at: 400 },
  ], [], options);
  assert.deepEqual(items.map((i) => [i.id, i.kind, i.title, i.href]), [
    ['task:t1', 'task', 'Fix the login', '/chat?mission=m2'],
    ['mission:m3', 'conversation', 'Talk about Hume', '/chat?mission=m3'],
  ]);
  assert.equal(items[0]!.project, 'site', 'the agent\'s project');
});

test('a task that never ran is an item, opened on its chat; the board\'s title wins', () => {
  const items = workItems(
    [{ id: 'm1', agent_name: 'ada', task_id: 't1', task_title: 'Old title', last_event_at: 50 }],
    [
      { id: 't1', title: 'New title', agent_name: 'ada', updated_at: 10 },
      { id: 't2', title: 'Write the docs', agent_name: 'kant', project: 'docs', updated_at: 60 },
    ],
    options,
  );
  assert.deepEqual(items.map((i) => [i.id, i.title, i.project, i.href]), [
    ['task:t2', 'Write the docs', 'docs', '/chat?task=t2'],
    ['task:t1', 'New title', 'site', '/chat?mission=m1'],
  ]);
});

test('a conversation with nothing to say is named, and seconds read as milliseconds', () => {
  const items = workItems([
    { id: 'a', agent_name: 'ada', mission: '', started_at: 1_700_000_000 },
    { id: 'b', agent_name: 'ada', mission: 'TASK_ID: 0123456789abcdef\nPlan the week', started_at: 1_700_000_001_000 },
  ], [], options);
  assert.deepEqual(items.map((i) => i.title), ['Plan the week', 'Untitled conversation']);
});
