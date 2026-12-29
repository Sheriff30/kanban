import { describe, expect, it } from 'vite-plus/test';

import { makeIssue, makeProject } from './testing/tracker';

import { isProblem, readQuery, suggestQuery } from './issueQuery';

const NOW = new Date('2026-06-15T12:00:00Z');
const project = makeProject([
  makeIssue(1, { title: 'Checkout', type: 'epic', statusId: 'doing' }),
  makeIssue(2, {
    title: 'Pay twice',
    type: 'bug',
    priority: 5,
    assigneeId: 'me',
    dueOn: '2026-06-16',
    epicId: 'i1',
    labels: ['payments'],
    sprintId: 's2',
  }),
  makeIssue(3, {
    title: 'Café map',
    type: 'story',
    priority: 2,
    assigneeId: 'omar',
    points: 5,
    sprintId: 's2',
    statusId: 'done',
    doneAt: '2026-06-14T09:00:00Z',
  }),
  makeIssue(4, { title: 'Write docs', priority: 3, dueOn: '2026-07-30', points: 2, labels: ['docs', 'payments'] }),
]);
const find = (text: string) => {
  const query = readQuery(text, project, NOW);
  return isProblem(query) ? `${query.problem}@${query.at} ${query.word}` : query.find(project.issues).map(({ number }) => number);
};

describe('the query language', () => {
  it.each([
    ['', [1, 2, 3, 4]],
    ['type = bug', [2]],
    ['type in (bug, story)', [2, 3]],
    ['type not in (bug, epic)', [3, 4]],
    ['assignee = me', [2]],
    ['assignee = omar', [3]],
    ['assignee is empty', [1, 4]],
    ['assignee is not empty and priority < high', [3]],
    ['priority >= medium', [1, 2, 4]],
    ['due <= 7d', [2]],
    ['due > today', [2, 4]],
    ['done >= -7d', [3]],
    ['status = done', [3]],
    ['status != "To do"', [1, 3]],
    ['sprint = active', [2, 3]],
    ['epic = checkout', [2]],
    ['epic = "K-1"', [2]],
    ['label = payments not type = bug', [4]],
    ['(type = bug or type = story) and points is empty', [2]],
    ['type = bug or type = story and points = 5', [2, 3]],
    ['cafe', [3]],
    ['text ~ "pay tw"', [2]],
    ['key = K-3', [3]],
    ['order by priority desc', [2, 1, 4, 3]],
    ['type != epic order by points desc, key', [3, 4, 2]],
  ])('%s', (text, numbers) => expect(find(text)).toEqual(numbers));

  it.each([
    ['colour = red', 'field@0 colour'],
    ['type =', 'value@6 '],
    ['type = bug and', 'value@14 '],
    ['(type = bug', 'bracket@11 '],
    ['type = bug )', 'bracket@11 )'],
    ['due < soon', 'value@6 soon'],
    ['text = "open', 'quote@7 "open'],
    ['order by nothing', 'field@9 nothing'],
    ['type not bug', 'operator@9 bug'],
  ])('says where it goes wrong: %s', (text, problem) => expect(find(text)).toBe(problem));
});

describe('finishing a query', () => {
  const offers = (text: string) => suggestQuery(text, project).map((each) => each.text);
  it('knows what may come next', () => {
    expect(offers('assi')).toEqual(['assignee']);
    expect(offers('type ')).toContain('=');
    expect(offers('type = b')).toEqual(['bug']);
    expect(offers('assignee = ')).toEqual(['me', 'empty', 'Sam', '"Omar Adel"']);
    expect(offers('type in (bug, s')).toEqual(['story']);
    expect(offers('type = bug o')).toEqual(['or', 'order by']);
    expect(offers('type = bug order by pr')).toEqual(['priority']);
  });
  it('puts it in place of the word that was begun', () => expect(suggestQuery('type = b', project)[0]?.from).toBe(7));
});
