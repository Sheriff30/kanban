import type { Issue, Project } from '@app-types';

export const makeIssue = (number: number, more: Partial<Issue> = {}): Issue => ({
  id: `i${number}`,
  number,
  type: 'task',
  title: `Issue ${number}`,
  description: '',
  statusId: 'todo',
  priority: 3,
  assigneeId: null,
  reporterId: 'me',
  epicId: null,
  sprintId: null,
  points: null,
  startsOn: null,
  dueOn: null,
  labels: [],
  checklist: [],
  rank: number * 1000,
  createdAt: '2026-06-01T09:00:00Z',
  updatedAt: '2026-06-10T09:00:00Z',
  doneAt: null,
  ...more,
});
/** A small project with two people, three steps and three sprints. */
export const makeProject = (issues: Issue[] = [], more: Partial<Project> = {}): Project => {
  const me = { id: 'me', name: 'Sam', color: 0, role: 'owner', userId: 'u1', isGone: false } as const;
  return {
    id: 'p1',
    key: 'K',
    name: 'Kiosk',
    about: '',
    isSample: false,
    me,
    people: [me, { id: 'omar', name: 'Omar Adel', color: 1, role: 'member', userId: null, isGone: false }],
    statuses: [
      { id: 'todo', name: 'To do', category: 'todo', wip: null, position: 1 },
      { id: 'doing', name: 'Doing', category: 'doing', wip: 2, position: 2 },
      { id: 'done', name: 'Done', category: 'done', wip: null, position: 3 },
    ],
    sprints: [
      { id: 's1', name: 'Sprint 1', goal: '', state: 'done', startsOn: '2026-05-25', endsOn: '2026-06-07', committed: 10, completed: 8 },
      {
        id: 's2',
        name: 'Sprint 2',
        goal: 'Pay',
        state: 'active',
        startsOn: '2026-06-08',
        endsOn: '2026-06-21',
        committed: 12,
        completed: null,
      },
      { id: 's3', name: 'Sprint 3', goal: '', state: 'planned', startsOn: null, endsOn: null, committed: null, completed: null },
    ],
    issues,
    links: [],
    rules: [],
    filters: [],
    ...more,
  };
};
