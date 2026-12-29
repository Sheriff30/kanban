import { type DragEvent, type FC, type FormEvent, useState } from 'react';
import { Link } from 'react-router';

import { Dialog } from '@components/ui';
import { Conditional } from '@components/utils';
import { useFormats } from '@views/shell';

import type { Issue, Sprint } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { SPRINT_DAYS } from '@constants';
import { cn, dayFromNow, rankBetween, velocity } from '@utils';

import { useAddSprint, useChangeSprint, useMoveIssue, useRemoveSprint, useStartSprint } from '@hooks/mutations';

import { GripVertical } from 'lucide-react';

import { DueMark } from './IssueCard';
import { Face, PriorityMark, TypeMark } from './marks';
import { AddIssue } from './NewIssue';
import { useProject } from './ProjectContext';
import { SprintLine } from './SprintLine';
import { Given } from './Given';

const pointsOf = (issues: Issue[]) => issues.reduce((sum, { points }) => sum + (points ?? 0), 0);

const SprintForm: FC<{ sprint: Sprint; isStart: boolean; onClose: () => void }> = ({ sprint, isStart, onClose }) => {
  const { t } = useAppTranslation('tracker');
  const { slug } = useProject();
  const { mutate: change } = useChangeSprint(slug);
  const { mutate: start } = useStartSprint(slug);
  const [name, setName] = useState(sprint.name);
  const [goal, setGoal] = useState(sprint.goal);
  const [endsOn, setEndsOn] = useState(dayFromNow(SPRINT_DAYS));
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    if (name !== sprint.name || goal !== sprint.goal) change({ id: sprint.id, name: name.trim(), goal: goal.trim() });
    if (isStart) start({ id: sprint.id, endsOn });
    onClose();
  };
  return (
    <form className="new-issue" onSubmit={handleSubmit}>
      <label className="field">
        <span>{t('sprint.name')}</span>
        <input required dir="auto" className="input" maxLength={60} value={name} onChange={({ target }) => setName(target.value)} />
      </label>
      <label className="field">
        <span>{t('sprint.goal')}</span>
        <input
          autoFocus
          dir="auto"
          className="input"
          maxLength={300}
          value={goal}
          placeholder={t('sprint.goalHint')}
          onChange={({ target }) => setGoal(target.value)}
        />
      </label>
      <Conditional.If condition={isStart}>
        <label className="field">
          <span>{t('sprint.ends')}</span>
          <input
            required
            type="date"
            className="input"
            min={dayFromNow(1)}
            value={endsOn}
            onChange={({ target }) => setEndsOn(target.value)}
          />
        </label>
      </Conditional.If>
      <div className="form-do">
        <button type="button" className="btn is-quiet" onClick={onClose}>
          {t('cancel')}
        </button>
        <button type="submit" className="btn">
          {t(isStart ? 'sprint.start' : 'save')}
        </button>
      </div>
    </form>
  );
};

type Drop = { list: string; at: number };
const Row: FC<{ issue: Issue; mark: 'above' | 'below' | null; onHold: (issue: Issue | null) => void }> = ({ issue, mark, onHold }) => {
  const { project, linkTo, isWriter } = useProject();
  const epic = project.issues.find(({ id }) => id === issue.epicId);
  const status = project.statuses.find(({ id }) => id === issue.statusId);
  const handleDragStart = (event: DragEvent<HTMLElement>) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', issue.title);
    onHold(issue);
  };
  return (
    <li
      className={cn('row', issue.doneAt && 'is-done', mark && `is-${mark}`)}
      draggable={isWriter}
      onDragStart={handleDragStart}
      onDragEnd={() => onHold(null)}
    >
      <GripVertical aria-hidden className="grip" />
      <TypeMark type={issue.type} />
      <span className="key">
        {project.key}-{issue.number}
      </span>
      <Link to={linkTo(issue.number)} draggable={false} dir="auto">
        {issue.title}
      </Link>
      <Given value={epic}>
        {(epic) => (
          <span className={cn('epic-chip', `is-${epic.number % 6}`)} dir="auto">
            {epic.title}
          </span>
        )}
      </Given>
      <DueMark issue={issue} />
      <span className={cn('status', `is-${status?.category}`)} dir="auto">
        {status?.name}
      </span>
      <PriorityMark priority={issue.priority} />
      <span className="points">{issue.points ?? '–'}</span>
      <Face person={project.people.find(({ id }) => id === issue.assigneeId)} />
    </li>
  );
};

/** What comes next, in order: the sprint that is on, those being planned, and everything else under them. */
export const Backlog: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, shown, isWriter } = useProject();
  const { number } = useFormats();
  const { mutate: move } = useMoveIssue(slug);
  const { mutate: addSprint } = useAddSprint(slug, project.id);
  const { mutate: removeSprint } = useRemoveSprint(slug);
  const [held, setHeld] = useState<Issue | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [form, setForm] = useState<{ sprint: Sprint; isStart: boolean } | null>(null);
  const { average } = velocity(project.sprints);
  const active = project.sprints.find(({ state }) => state === 'active');
  const planned = project.sprints.filter(({ state }) => state === 'planned');
  const work = shown.filter(({ type }) => type !== 'epic').toSorted((a, b) => a.rank - b.rank);
  const lists = [
    ...[...(active ? [active] : []), ...planned].map((sprint) => ({
      id: sprint.id,
      sprint,
      issues: work.filter(({ sprintId }) => sprintId === sprint.id),
    })),
    { id: '', sprint: null, issues: work.filter(({ sprintId, doneAt }) => !sprintId && !doneAt) },
  ];
  const handleOver = (event: DragEvent<HTMLElement>, list: string, count: number) => {
    if (!held) return;
    event.preventDefault();
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('.row')];
    const at = rows.findIndex((row) => {
      const { top, height } = row.getBoundingClientRect();
      return event.clientY < top + height / 2;
    });
    const next = { list, at: at < 0 ? count : at };
    if (drop?.list !== next.list || drop.at !== next.at) setDrop(next);
  };
  const place = (issue: Issue, list: string, issues: Issue[], at: number) => {
    const isBefore = issues.indexOf(issue);
    const others = issues.filter(({ id }) => id !== issue.id);
    const index = isBefore >= 0 && isBefore < at ? at - 1 : at;
    if (isBefore === index) return;
    // At the end of the list, it goes after everything there is: what a filter hides stays above it.
    const [after, before] = [others[index - 1], others[index]];
    move({ id: issue.id, after: after?.id, before: before?.id, changes: { sprintId: list || null }, rank: rankBetween(after, before) });
  };
  return (
    <div className="backlog">
      {lists.map(({ id, sprint, issues }) => {
        const points = pointsOf(issues);
        const isMuch = !!sprint && sprint.state === 'planned' && average !== null && points > average;
        const handleDragLeave = (event: DragEvent<HTMLElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDrop(null);
        };
        const handleDrop = (event: DragEvent<HTMLElement>) => {
          event.preventDefault();
          if (held && drop) place(held, id, issues, drop.at);
          setHeld(null);
          setDrop(null);
        };
        return (
          <section
            key={id || 'backlog'}
            aria-label={sprint?.name ?? t('backlog.name')}
            className={cn(drop?.list === id && 'is-over')}
            onDragOver={(event) => handleOver(event, id, issues.length)}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <header>
              <Given value={sprint?.state === 'active' && sprint}>{(running) => <SprintLine sprint={running} />}</Given>
              <Conditional.If condition={sprint?.state !== 'active'}>
                <h2 dir="auto">{sprint?.name ?? t('backlog.name')}</h2>
                <Given value={sprint?.goal}>{(goal) => <span dir="auto">{goal}</span>}</Given>
              </Conditional.If>
              <span className="grow" />
              <span
                className={cn('fact', isMuch && 'is-late')}
                title={average === null ? undefined : t('backlog.usual', { count: average })}
              >
                {t('backlog.sum', { count: issues.length, points: number(points) })}
                {isMuch && ` ${t('backlog.much', { count: average })}`}
              </span>
              <Given value={isWriter && sprint?.state === 'planned' && sprint}>
                {(next) => (
                  <>
                    <button type="button" className="btn is-quiet is-small" onClick={() => setForm({ sprint: next, isStart: false })}>
                      {t('edit')}
                    </button>
                    <Conditional.If condition={!issues.length}>
                      <button type="button" className="btn is-quiet is-small" onClick={() => removeSprint(next.id)}>
                        {t('remove')}
                      </button>
                    </Conditional.If>
                    <button
                      type="button"
                      className="btn is-small"
                      disabled={!!active || !issues.length}
                      title={active ? t('sprint.oneAtATime') : undefined}
                      onClick={() => setForm({ sprint: next, isStart: true })}
                    >
                      {t('sprint.start')}
                    </button>
                  </>
                )}
              </Given>
              <Conditional.If condition={isWriter && !sprint}>
                <button
                  type="button"
                  className="btn is-quiet is-small"
                  onClick={() => addSprint(t('sprint.next', { number: project.sprints.length + 1 }))}
                >
                  {t('sprint.new')}
                </button>
              </Conditional.If>
            </header>
            <ul>
              {issues.map((issue, index) => (
                <Row
                  key={issue.id}
                  issue={issue}
                  onHold={setHeld}
                  mark={
                    drop?.list !== id
                      ? null
                      : drop.at === index
                        ? 'above'
                        : drop.at === issues.length && index === issues.length - 1
                          ? 'below'
                          : null
                  }
                />
              ))}
              <Conditional.If condition={!issues.length}>
                <li className="nothing">{t(sprint ? 'backlog.emptySprint' : 'backlog.empty')}</li>
              </Conditional.If>
            </ul>
            <Conditional.If condition={isWriter}>
              <AddIssue name={sprint?.name ?? t('backlog.name')} defaults={{ sprintId: id || null }} />
            </Conditional.If>
          </section>
        );
      })}
      <Dialog open={!!form} onOpenChange={() => setForm(null)}>
        <Dialog.Content
          size="md"
          title={t(form?.isStart ? 'sprint.starting' : 'sprint.editing')}
          description={form?.isStart && average !== null ? t('backlog.usual', { count: average }) : undefined}
        >
          <Given value={form}>{(form) => <SprintForm key={form.sprint.id} {...form} onClose={() => setForm(null)} />}</Given>
        </Dialog.Content>
      </Dialog>
    </div>
  );
};
