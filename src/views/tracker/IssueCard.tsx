import type { ComponentProps, FC } from 'react';
import { Link } from 'react-router';

import { Conditional } from '@components/utils';

import { useFormats } from '@views/shell';

import type { Issue } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { blockersOf, cn, dayFromNow, isLate, progressOf } from '@utils';

import { CalendarDays, ListChecks, OctagonX } from 'lucide-react';

import { Face, PriorityMark, TypeMark } from './marks';
import { useProject } from './ProjectContext';
import { Given } from './Given';

/** The day it is due, red once it has passed. */
export const DueMark: FC<{ issue: Pick<Issue, 'dueOn' | 'doneAt'> }> = ({ issue }) => {
  const { t } = useAppTranslation('tracker');
  const { date } = useFormats();
  if (!issue.dueOn) return null;
  const isPast = isLate(issue, dayFromNow());
  return (
    <span className={cn('fact', isPast && 'is-late')} title={t(isPast ? 'late' : 'fields.dueOn')}>
      <CalendarDays aria-hidden />
      {date(`${issue.dueOn}T12:00:00`, 'short')}
    </span>
  );
};

type Props = Omit<ComponentProps<'article'>, 'children'> & { issue: Issue; isLifted?: boolean; isHeld?: boolean };

export const IssueCard: FC<Props> = ({ issue, isLifted, isHeld, className, ...props }) => {
  const { t } = useAppTranslation('tracker');
  const { project, linkTo } = useProject();
  const person = project.people.find(({ id }) => id === issue.assigneeId);
  const epic = project.issues.find(({ id }) => id === issue.epicId);
  const blockers = issue.doneAt ? [] : blockersOf(project, issue.id);
  const done = issue.checklist.filter((step) => step.done).length;
  return (
    <article {...props} className={cn('card', isLifted && 'is-lifted', isHeld && 'is-held', className)}>
      <h3>
        <Link to={linkTo(issue.number)} preventScrollReset draggable={false} dir="auto">
          {issue.title}
        </Link>
      </h3>
      <Conditional.If condition={!!epic || issue.labels.length > 0}>
        <p className="chips">
          <Given value={epic}>
            {(epic) => (
              <span className={cn('epic-chip', `is-${epic.number % 6}`)} dir="auto">
                {epic.title}
              </span>
            )}
          </Given>
          {issue.labels.slice(0, 3).map((label) => (
            <span key={label} dir="auto">
              {label}
            </span>
          ))}
        </p>
      </Conditional.If>
      <footer>
        <div>
          <TypeMark type={issue.type} />
          <span className="key">
            {project.key}-{issue.number}
          </span>
          <PriorityMark priority={issue.priority} />
          <Conditional.If condition={blockers.length > 0}>
            <span
              className="fact is-late"
              title={t('blockedBy', { keys: blockers.map(({ number }) => `${project.key}-${number}`).join(' ') })}
            >
              <OctagonX aria-hidden />
              {t('blocked')}
            </span>
          </Conditional.If>
          <Conditional.If condition={issue.checklist.length > 0}>
            <span className="fact" title={t('fields.checklist')}>
              <ListChecks aria-hidden />
              {done}/{issue.checklist.length}
            </span>
          </Conditional.If>
          <DueMark issue={issue} />
        </div>
        <Conditional.If condition={issue.points !== null}>
          <span className="points" title={t('fields.points')}>
            {issue.points}
          </span>
        </Conditional.If>
        <Face person={person} />
      </footer>
    </article>
  );
};

/** How much of an epic is done, as a line and in numbers. */
export const EpicProgress: FC<{ epicId: string }> = ({ epicId }) => {
  const { t } = useAppTranslation('tracker');
  const { project } = useProject();
  const { done, total } = progressOf(project, epicId);
  return (
    <span className="progress" role="img" aria-label={t('epicDone', { done, total })}>
      <span style={{ inlineSize: `${total ? (done / total) * 100 : 0}%` }} />
    </span>
  );
};
