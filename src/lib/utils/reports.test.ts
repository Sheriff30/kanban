import { describe, expect, it } from 'vite-plus/test';

import type { IssueEvent } from '@app-types';

import { makeIssue, makeProject } from './testing/tracker';

import { burndown, cycleTimes, flow, percentile, velocity, workload } from './reports';

const event = (issueId: string, field: string, after: unknown, at: string): IssueEvent => ({
  id: 1,
  issueId,
  memberId: null,
  field,
  before: null,
  after,
  rule: null,
  at,
});
const project = makeProject([
  makeIssue(1, { sprintId: 's2', points: 5, statusId: 'done', doneAt: '2026-06-10T12:00:00Z' }),
  makeIssue(2, { sprintId: 's2', points: 3, assigneeId: 'omar', statusId: 'doing' }),
  makeIssue(3, { sprintId: 's2', points: 2, createdAt: '2026-06-09T12:00:00Z' }),
]);
const events = [
  event('i1', 'status_id', 'doing', '2026-06-08T12:00:00Z'),
  event('i1', 'status_id', 'done', '2026-06-10T12:00:00Z'),
  event('i2', 'status_id', 'doing', '2026-06-09T12:00:00Z'),
  event('i3', 'sprint_id', 's2', '2026-06-09T12:00:00Z'),
];

describe('reports', () => {
  it('burns down, up when something is added, and leaves the future open', () => {
    const [sprint] = project.sprints.filter(({ id }) => id === 's2');
    const days = burndown(sprint!, project.issues, events, '2026-06-11');
    expect(days.slice(0, 5).map(({ left }) => left)).toEqual([8, 10, 5, 5, null]);
    expect([days[0]?.ideal, days.at(-1)?.ideal, days.length]).toEqual([8, 0, 14]);
  });
  it('knows what a sprint gets done', () =>
    expect(velocity(project.sprints)).toEqual({ sprints: [{ id: 's1', name: 'Sprint 1', committed: 10, completed: 8 }], average: 8 }));
  it('counts each step on each day', () => {
    const days = flow(project, events, 3, Date.parse('2026-06-10T13:00:00Z'));
    expect(days.map(({ counts }) => [counts['todo'], counts['doing'], counts['done']])).toEqual([
      [1, 1, 0],
      [1, 2, 0],
      [1, 1, 1],
    ]);
  });
  it('times work from when it began', () => {
    expect(cycleTimes(project, events).map(({ days }) => days)).toEqual([2]);
    expect([percentile([1, 2, 3, 10], 50), percentile([1, 2, 3, 10], 85), percentile([], 50)]).toEqual([2, 10, 0]);
  });
  it('says who has how much', () =>
    expect(workload(project).map(({ person, points, count }) => [person?.name, points, count])).toEqual([
      ['Omar Adel', 3, 1],
      ['Sam', 0, 0],
      [undefined, 2, 1],
    ]));
});
