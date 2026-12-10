/**
 * How the search box ranks and groups (Worklist direction, C1): actions and
 * recent work at rest, one group per kind once typed, the best group first.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIONS_PREFIX, RECENT_AT_REST, flatten, listKeys, listSearch, matchRank, scoreItem, type SearchItem, type SearchSources } from './rank';

const item = (kind: SearchItem['kind'], label: string, extra: Partial<SearchItem> = {}): SearchItem => ({
  id: `${kind}:${label}`, kind, label, where: '', ...extra,
});

const sources = (over: Partial<SearchSources> = {}): SearchSources => ({
  actions: [item('action', 'New task'), item('action', 'New agent'), item('action', 'Open Settings')],
  pages: [item('page', 'Cockpit'), item('page', 'Kanban'), item('page', 'Triggers'), item('page', 'Acme reports', { where: 'System' })],
  agents: [item('agent', 'Ada', { where: 'Website' }), item('agent', 'Kant', { keywords: ['reviewer'] })],
  work: Array.from({ length: 8 }, (_, i) => item('work', `Work ${i}`, { where: 'Task · Ada' })),
  projects: [item('project', 'Website', { keywords: ['site'] })],
  settings: [],
  ...over,
});

test('a query that starts the name beats one that starts a word, which beats one inside', () => {
  assert.equal(matchRank('kan', 'Kanban'), 3);
  assert.equal(matchRank('rep', 'Acme reports'), 2);
  assert.equal(matchRank('ban', 'Kanban'), 1);
  assert.equal(matchRank('zz', 'Kanban'), 0);
  assert.equal(matchRank('resume', 'Résumé'), 3, 'accents are ignored'); // french-ok: an accented word is what this line tests
  assert.ok(scoreItem('kan', item('page', 'Kanban')) > scoreItem('kan', item('agent', 'Kant the long-named reviewer')));
});

test('words spread over the name and the place still match; one missing word does not', () => {
  assert.ok(scoreItem('website ada', item('agent', 'Ada', { where: 'Website' })) > 0);
  assert.equal(scoreItem('website bob', item('agent', 'Ada', { where: 'Website' })), 0);
  assert.equal(scoreItem('reviewer', item('agent', 'Kant', { keywords: ['reviewer'] })) > 0, true, 'a keyword answers');
  assert.equal(scoreItem('hidden', item('setting', 'Theme', { floor: 1 })), 1, 'found by an index of its own');
});

test('at rest: the actions, then the most recent work, cut short', () => {
  const sections = listSearch('  ', sources());
  assert.deepEqual(sections.map((s) => s.id), ['actions', 'recent']);
  assert.equal(sections[1]!.items.length, RECENT_AT_REST);
  assert.equal(sections[1]!.items[0]!.label, 'Work 0', 'in the order given: most recent first');
  assert.deepEqual(listSearch('', sources({ work: [] })).map((s) => s.id), ['actions'], 'no work, no empty group');
});

test('typed: one group per kind, the one with the best match first', () => {
  // Both start with the query; the shorter name is the closer match.
  assert.deepEqual(listSearch('kan', sources()).map((s) => s.id), ['agents', 'pages']);
  assert.deepEqual(listSearch('kanb', sources()).map((s) => s.id), ['pages']);
  assert.equal(listSearch('website', sources())[0]!.id, 'projects');
  assert.deepEqual(flatten(listSearch('nothing like it', sources())), []);
  assert.equal(listSearch('work', sources()).find((s) => s.id === 'work')!.items.length, 8);
});

test('">" keeps the actions only', () => {
  assert.deepEqual(flatten(listSearch(ACTIONS_PREFIX, sources())).map((i) => i.label), ['New task', 'New agent', 'Open Settings']);
  assert.deepEqual(flatten(listSearch(`${ACTIONS_PREFIX} agent`, sources())).map((i) => i.label), ['New agent']);
});

test('the list of keys groups by scope and filters by name or scope', () => {
  const keys = [
    { ...item('key', 'Open the search box'), scope: 'everywhere' },
    { ...item('key', 'Send the message', { keywords: ['Composer'] }), scope: 'composer' },
  ];
  assert.deepEqual(listKeys('', keys, ['everywhere', 'composer']).map((s) => s.id), ['everywhere', 'composer']);
  assert.deepEqual(listKeys('composer', keys, ['everywhere', 'composer']).map((s) => s.id), ['composer']);
});
