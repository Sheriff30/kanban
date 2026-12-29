import { describe, expect, it } from 'vite-plus/test';

import { blockersOf, keyFrom, lanesOf, progressOf, rankBetween, toColumns, toCsv, withChanges } from './issues';
import { makeIssue, makeProject } from './testing/tracker';

const project = makeProject(
  [makeIssue(1, { type: 'epic' }), makeIssue(2, { epicId: 'i1', assigneeId: 'omar' }), makeIssue(3, { title: '=SUM("a",1)' })],
  { links: [{ id: 'l', fromId: 'i2', toId: 'i3', kind: 'blocks' }] },
);

describe('issues', () => {
  it('change on the screen as they will in the database', () => {
    const next = withChanges(project, ['i3'], { statusId: 'done' }, 1500);
    expect(next.issues.map(({ number }) => number)).toEqual([1, 3, 2]);
    expect(next.issues[1]?.doneAt).toBeTruthy();
    expect(withChanges(next, ['i3'], { statusId: 'todo' }).issues[1]?.doneAt).toBeNull();
    expect(withChanges(project, ['i2'], { type: 'epic' }).issues[1]?.epicId).toBeNull();
    expect(toColumns({ statusId: 'x', dueOn: null })).toEqual({ status_id: 'x', due_on: null });
  });
  it('find their place between two others, or at an end', () => {
    const [one, two] = project.issues;
    expect([rankBetween(one, two), rankBetween(two, undefined), rankBetween(undefined, one), rankBetween(undefined, undefined)]).toEqual([
      1500, 3000, 500, 1000,
    ]);
  });
  it('stand in rows that say what is dropped there', () => {
    const rows = lanesOf(project, project.issues.slice(1), 'assignee');
    expect(rows.map(({ changes, issues }) => [changes, issues.length])).toEqual([
      [{ assigneeId: 'omar' }, 1],
      [{ assigneeId: null }, 1],
    ]);
    expect(lanesOf(project, project.issues.slice(1), 'epic').map(({ id }) => id)).toEqual(['i1', 'none']);
  });
  it('know what stands in their way, and how far an epic is', () => {
    expect(blockersOf(project, 'i3').map(({ id }) => id)).toEqual(['i2']);
    expect(progressOf(withChanges(project, ['i2'], { statusId: 'done' }), 'i1')).toEqual({ done: 1, total: 1 });
  });
  it('make a key out of a name', () =>
    expect(['Delivery App', 'Kiosk', 'مشروع', 'a b c d e f g'].map(keyFrom)).toEqual(['DA', 'KIO', '', 'ABCDE']));
  it('go to a spreadsheet as text, never as a formula', () =>
    expect(toCsv(project, project.issues.slice(2)).split('\r\n')[1]).toContain(`"'=SUM(""a"",1)"`));
});
