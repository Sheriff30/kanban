import type { Issue, IssueEvent, Project, Sprint, Status } from '@app-types';

const DAY = 86_400_000;
const dayOf = (time: number) => {
  const date = new Date(time);
  return new Date(time - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
export const daysBetween = (from: string, to: string) => {
  const days: string[] = [];
  for (let time = Date.parse(`${from}T12:00:00Z`); time <= Date.parse(`${to}T12:00:00Z`); time += DAY)
    days.push(new Date(time).toISOString().slice(0, 10));
  return days;
};
const sum = (numbers: number[]) => numbers.reduce((total, each) => total + each, 0);

/** For each day of a sprint, the points still to do, as they were at its end. Null for the days that haven't come. */
export const burndown = (sprint: Sprint, issues: Issue[], events: IssueEvent[], today = dayOf(Date.now())) => {
  if (!sprint.startsOn || !sprint.endsOn) return [];
  const { startsOn, endsOn } = sprint;
  const own = issues.filter(({ sprintId }) => sprintId === sprint.id);
  // What came in after the start makes the line go up on that day, and isn't pretended to have been there.
  const cameOn = new Map(
    events
      .filter(({ field, after }) => field === 'sprint_id' && after === sprint.id)
      .map(({ issueId, at }) => [issueId, dayOf(Date.parse(at))]),
  );
  const days = daysBetween(startsOn, endsOn);
  const first = sum(own.filter(({ id }) => (cameOn.get(id) ?? startsOn) <= startsOn).map(({ points }) => points ?? 0));
  return days.map((day, index) => ({
    day,
    ideal: days.length > 1 ? first * (1 - index / (days.length - 1)) : 0,
    left:
      day > today
        ? null
        : sum(
            own
              .filter(({ id, doneAt }) => (cameOn.get(id) ?? startsOn) <= day && !(doneAt && dayOf(Date.parse(doneAt)) <= day))
              .map(({ points }) => points ?? 0),
          ),
  }));
};

/** What each finished sprint promised and what it did, with what the last three make a fair guess for the next. */
export const velocity = (sprints: Sprint[]) => {
  const finished = sprints.filter(({ state }) => state === 'done').slice(-8);
  const last = finished.slice(-3).map(({ completed }) => completed ?? 0);
  return {
    sprints: finished.map(({ id, name, committed, completed }) => ({ id, name, committed: committed ?? 0, completed: completed ?? 0 })),
    average: last.length ? Math.round(sum(last) / last.length) : null,
  };
};

const movesOf = (events: IssueEvent[]) => {
  const moves = new Map<string, { at: number; to: string }[]>();
  for (const { issueId, field, after, at } of events.toSorted((a, b) => a.at.localeCompare(b.at))) {
    if (field === 'status_id' && typeof after === 'string')
      moves.set(issueId, [...(moves.get(issueId) ?? []), { at: Date.parse(at), to: after }]);
  }
  return moves;
};
/** How many issues stood at each step at the end of each day. A band that widens is where work is waiting. */
export const flow = (
  { issues, statuses }: Pick<Project, 'issues' | 'statuses'>,
  events: IssueEvent[],
  length: number,
  now = Date.now(),
) => {
  const moves = movesOf(events);
  const [first] = statuses;
  const work = issues.filter(({ type }) => type !== 'epic');
  return Array.from({ length }, (_, index) => {
    const end = now - (length - 1 - index) * DAY;
    const counts: Record<string, number> = Object.fromEntries(statuses.map(({ id }) => [id, 0]));
    for (const issue of work) {
      if (Date.parse(issue.createdAt) > end) continue;
      const own = moves.get(issue.id) ?? [];
      const at = own.findLast((move) => move.at <= end)?.to ?? (own.length ? first?.id : issue.statusId);
      if (at !== undefined && at in counts) counts[at] = (counts[at] ?? 0) + 1;
    }
    return { day: dayOf(end), counts };
  });
};

/** How long finished work took, from the first step that isn't "to do". */
export const cycleTimes = ({ issues, statuses }: Pick<Project, 'issues' | 'statuses'>, events: IssueEvent[]) => {
  const moves = movesOf(events);
  const isWork = new Set(statuses.filter(({ category }) => category !== 'todo').map(({ id }) => id));
  return issues
    .flatMap((issue) => {
      if (!issue.doneAt || issue.type === 'epic') return [];
      const start = moves.get(issue.id)?.find(({ to }) => isWork.has(to))?.at;
      const end = Date.parse(issue.doneAt);
      return start === undefined || start > end ? [] : [{ issue, day: dayOf(end), days: Math.max(0.1, (end - start) / DAY) }];
    })
    .toSorted((a, b) => a.day.localeCompare(b.day));
};
/** The value that so many of a hundred are at or under. */
export const percentile = (numbers: number[], share: number) => {
  const sorted = numbers.toSorted((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((share / 100) * sorted.length) - 1)] ?? 0;
};

/** What each person has open, by step. Nobody's comes last. */
export const workload = ({ issues, people, statuses }: Project) => {
  const open = issues.filter(({ doneAt, type }) => !doneAt && type !== 'epic');
  const steps = statuses.filter(({ category }) => category !== 'done');
  const countOf = (own: Issue[]) => ({
    points: sum(own.map(({ points }) => points ?? 0)),
    count: own.length,
    steps: steps.map((status: Status) => ({ status, count: own.filter(({ statusId }) => statusId === status.id).length })),
  });
  return [
    ...people
      .filter(({ isGone }) => !isGone)
      .map((person) => ({ person, ...countOf(open.filter(({ assigneeId }) => assigneeId === person.id)) }))
      .toSorted((a, b) => b.points - a.points),
    { person: null, ...countOf(open.filter(({ assigneeId }) => !assigneeId)) },
  ];
};
