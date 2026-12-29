import type { Issue, IssueChanges, Person, Project } from '@app-types';

/** Words for the fields as the database has them. The one place where the two meet. */
const COLUMNS: Record<keyof IssueChanges, string> = {
  type: 'type',
  title: 'title',
  description: 'description',
  statusId: 'status_id',
  priority: 'priority',
  assigneeId: 'assignee_id',
  epicId: 'epic_id',
  sprintId: 'sprint_id',
  points: 'points',
  startsOn: 'starts_on',
  dueOn: 'due_on',
  labels: 'labels',
  checklist: 'checklist',
};
export const toColumns = (changes: IssueChanges) =>
  Object.fromEntries(Object.entries(changes).map(([field, value]) => [COLUMNS[field as keyof IssueChanges], value]));

/** The project as it will be once the database has done the same. */
export const withChanges = (project: Project, ids: string[], changes: IssueChanges, rank?: number): Project => {
  const isDone = changes.statusId && project.statuses.find(({ id }) => id === changes.statusId)?.category === 'done';
  const change = (issue: Issue): Issue => ({
    ...issue,
    ...changes,
    ...(changes.type === 'epic' && { epicId: null, sprintId: null }),
    ...(changes.statusId && { doneAt: isDone ? (issue.doneAt ?? new Date().toISOString()) : null }),
    ...(rank !== undefined && { rank }),
  });
  const issues = project.issues.map((issue) => (ids.includes(issue.id) ? change(issue) : issue));
  return { ...project, issues: rank === undefined ? issues : issues.toSorted((a, b) => a.rank - b.rank) };
};
/** Between its new neighbours: the same place the database will find. */
export const rankBetween = (after: Issue | undefined, before: Issue | undefined) => {
  const low = after?.rank ?? (before ? before.rank - 1000 : 0);
  return (low + (before?.rank ?? low + 2000)) / 2;
};

export type GroupBy = 'none' | 'assignee' | 'epic' | 'priority';
export type Lane = { id: string; changes: IssueChanges; person?: Person; epic?: Issue; priority?: number; issues: Issue[] };
/** The rows of the board. What is dropped in a row takes on what the row stands for. */
export const lanesOf = ({ people, issues: all }: Project, issues: Issue[], by: GroupBy): Lane[] => {
  if (by === 'none') return [{ id: 'all', changes: {}, issues }];
  if (by === 'priority')
    return [5, 4, 3, 2, 1]
      .map((priority) => ({
        id: String(priority),
        priority,
        changes: { priority },
        issues: issues.filter((issue) => issue.priority === priority),
      }))
      .filter((lane) => lane.issues.length);
  if (by === 'assignee')
    return [
      ...people
        .filter(({ isGone }) => !isGone)
        .map((person) => ({
          id: person.id,
          person,
          changes: { assigneeId: person.id },
          issues: issues.filter(({ assigneeId }) => assigneeId === person.id),
        })),
      {
        id: 'nobody',
        changes: { assigneeId: null },
        issues: issues.filter(({ assigneeId }) => !people.some(({ id, isGone }) => id === assigneeId && !isGone)),
      },
    ].filter((lane) => lane.issues.length);
  const epics = all.filter(({ type }) => type === 'epic');
  return [
    ...epics.map((epic) => ({
      id: epic.id,
      epic,
      changes: { epicId: epic.id },
      issues: issues.filter(({ epicId }) => epicId === epic.id),
    })),
    { id: 'none', changes: { epicId: null }, issues: issues.filter(({ epicId }) => !epicId) },
  ].filter((lane) => lane.issues.length);
};

export const canWrite = ({ role }: Person) => role !== 'viewer';
export const isAdmin = ({ role }: Person) => role === 'admin' || role === 'owner';
/** What still stands in the way of an issue. */
export const blockersOf = ({ links, issues }: Project, id: string) =>
  links
    .filter(({ toId, kind }) => kind === 'blocks' && toId === id)
    .flatMap(({ fromId }) => issues.find((issue) => issue.id === fromId && !issue.doneAt) ?? []);
export const progressOf = ({ issues }: Pick<Project, 'issues'>, epicId: string) => {
  const own = issues.filter((issue) => issue.epicId === epicId);
  return { done: own.filter(({ doneAt }) => doneAt).length, total: own.length };
};
/** A key out of a name: "Delivery App" is DA, "Kiosk" is KIO. Empty when there is no Latin letter to make one from. */
export const keyFrom = (name: string) => {
  const words = name.toUpperCase().match(/[A-Z][A-Z0-9]*/g) ?? [];
  return (words.length > 1 ? words.map(([first]) => first).join('') : (words[0] ?? '')).slice(0, words.length > 1 ? 5 : 3);
};
export const isLate = ({ dueOn, doneAt }: Pick<Issue, 'dueOn' | 'doneAt'>, today: string) => !!dueOn && !doneAt && dueOn < today;

const cell = (value: string | number | null) => {
  // A cell that begins like a formula would be run by a spreadsheet: it is made plain text.
  const text = String(value ?? '').replace(/^[=+\-@\t\r]/, "'$&");
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
export const toCsv = ({ key, people, statuses, sprints, issues: all }: Project, issues: Issue[]) => {
  const nameOf = (list: { id: string; name: string }[], id: string | null) => list.find((each) => each.id === id)?.name ?? '';
  const rows = issues.map((issue) => [
    `${key}-${issue.number}`,
    issue.type,
    issue.title,
    nameOf(statuses, issue.statusId),
    issue.priority,
    nameOf(people, issue.assigneeId),
    nameOf(sprints, issue.sprintId),
    all.find(({ id }) => id === issue.epicId)?.title ?? '',
    issue.points,
    issue.dueOn,
    issue.labels.join(' '),
    issue.createdAt.slice(0, 10),
    issue.doneAt?.slice(0, 10) ?? '',
  ]);
  return [
    ['Key', 'Type', 'Title', 'Status', 'Priority', 'Assignee', 'Sprint', 'Epic', 'Points', 'Due', 'Labels', 'Created', 'Done'],
    ...rows,
  ]
    .map((row) => row.map(cell).join(','))
    .join('\r\n');
};
