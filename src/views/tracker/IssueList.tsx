import { type FC, useState } from 'react';
import { Link } from 'react-router';

import { ConfirmDialog } from '@components/shared';
import { Conditional } from '@components/utils';

import type { Issue, IssueChanges } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { PRIORITIES } from '@constants';
import { cn, PRIORITY_NAMES, toCsv } from '@utils';

import { useRemoveIssues } from '@hooks/mutations';

import { ArrowDown, ArrowUp, Download } from 'lucide-react';

import { DueMark } from './IssueCard';
import { Face, PriorityMark, TypeMark } from './marks';
import { Pick } from './Pick';
import { useProject } from './ProjectContext';

const COLUMNS = ['key', 'title', 'status', 'priority', 'assignee', 'sprint', 'points', 'due'] as const;
/** The query's word for each column, for a press on its name to become part of the question. */
const orderOf = (query: string) => /\border by (\w+)(?: (asc|desc))?\s*$/i.exec(query);
const PAGE = 100;

/** Every issue the question finds, to go through quickly: change one in its cell, or many at once. */
export const IssueList: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, shown, query, setQuery, linkTo, isWriter, change } = useProject();
  const { mutate: remove } = useRemoveIssues(slug);
  const [chosen, setChosen] = useState<string[]>([]);
  const [most, setMost] = useState(PAGE);
  const [isRemoving, setIsRemoving] = useState(false);
  const [, by, way] = orderOf(query) ?? [];
  const Arrow = way?.toLowerCase() === 'desc' ? ArrowDown : ArrowUp;
  const rows = shown.slice(0, most);
  const own = shown.filter(({ id }) => chosen.includes(id));
  const people = [
    { value: '', label: t('nobody') },
    ...project.people.filter(({ isGone }) => !isGone).map(({ id, name }) => ({ value: id, label: name })),
  ];
  const steps = project.statuses.map(({ id, name }) => ({ value: id, label: name }));
  const priorities = PRIORITIES.map((value) => ({ value: String(value), label: t(`priorities.${PRIORITY_NAMES[value]}`) }));
  const sprints = [
    { value: '', label: t('backlog.name') },
    ...project.sprints.filter(({ state }) => state !== 'done').map(({ id, name }) => ({ value: id, label: name })),
  ];
  const handleSort = (column: string) => {
    const rest = query.replace(orderOf(query)?.[0] ?? '\u0000', '').trim();
    const next = by !== column ? `order by ${column}` : way?.toLowerCase() === 'desc' ? '' : `order by ${column} desc`;
    setQuery(`${rest} ${next}`.trim());
  };
  const handleDownload = () => {
    // The mark at the start tells Excel the letters are UTF-8.
    const url = URL.createObjectURL(new Blob([`\uFEFF${toCsv(project, shown)}`], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `${project.key.toLowerCase()}-issues.csv` }).click();
    URL.revokeObjectURL(url);
  };
  const handleMany = (changes: IssueChanges) => change(own, changes);
  const nameOf = (issue: Issue) => `${project.key}-${issue.number}`;
  const handleRemove = () => {
    remove(own.map(({ id }) => id));
    setChosen([]);
  };
  return (
    <div className="list-page">
      <div className="view-bar">
        <Conditional>
          <Conditional.If condition={!!own.length}>
            <div className="many" role="group" aria-label={t('many.name')}>
              <strong>{t('many.chosen', { count: own.length })}</strong>
              <Pick
                aria-label={t('fields.statusId')}
                value=""
                options={[{ value: '', label: t('fields.statusId') }, ...steps]}
                onPick={(statusId) => statusId && handleMany({ statusId })}
              />
              <Pick
                aria-label={t('fields.assigneeId')}
                value="?"
                options={[{ value: '?', label: t('fields.assigneeId') }, ...people]}
                onPick={(id) => id !== '?' && handleMany({ assigneeId: id || null })}
              />
              <Pick
                aria-label={t('fields.priority')}
                value=""
                options={[{ value: '', label: t('fields.priority') }, ...priorities]}
                onPick={(value) => value && handleMany({ priority: Number(value) })}
              />
              <Pick
                aria-label={t('fields.sprintId')}
                value="?"
                options={[{ value: '?', label: t('fields.sprintId') }, ...sprints]}
                onPick={(id) => id !== '?' && handleMany({ sprintId: id || null })}
              />
              <button type="button" className="btn is-quiet is-small" onClick={() => setIsRemoving(true)}>
                {t('remove')}
              </button>
              <button type="button" className="link" onClick={() => setChosen([])}>
                {t('many.none')}
              </button>
            </div>
          </Conditional.If>
          <Conditional.Else>
            <p className="hint">{t('list.count', { count: shown.length })}</p>
          </Conditional.Else>
        </Conditional>
        <span className="grow" />
        <button type="button" className="btn is-quiet is-small" onClick={handleDownload}>
          <Download aria-hidden />
          {t('list.csv')}
        </button>
      </div>
      <div className="table-box" tabIndex={0} role="region" aria-label={t('views.list')}>
        <table>
          <thead>
            <tr>
              <Conditional.If condition={isWriter}>
                <th>
                  <input
                    type="checkbox"
                    aria-label={t('many.all')}
                    checked={own.length > 0 && own.length === shown.length}
                    onChange={({ target }) => setChosen(target.checked ? shown.map(({ id }) => id) : [])}
                  />
                </th>
              </Conditional.If>
              {COLUMNS.map((column) => {
                const isBy = by === column || (column === 'title' && by === 'text');
                return (
                  <th key={column} aria-sort={isBy ? (way?.toLowerCase() === 'desc' ? 'descending' : 'ascending') : 'none'}>
                    <button type="button" onClick={() => handleSort(column === 'title' ? 'text' : column)}>
                      {t(`columns.${column}`)}
                      <Conditional.If condition={isBy}>
                        <Arrow aria-hidden />
                      </Conditional.If>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((issue) => (
              <tr key={issue.id} className={cn(chosen.includes(issue.id) && 'is-chosen', issue.doneAt && 'is-done')}>
                <Conditional.If condition={isWriter}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={t('many.one', { key: nameOf(issue) })}
                      checked={chosen.includes(issue.id)}
                      onChange={({ target }) => setChosen(target.checked ? [...chosen, issue.id] : chosen.filter((id) => id !== issue.id))}
                    />
                  </td>
                </Conditional.If>
                <td>
                  <span className="cell-key">
                    <TypeMark type={issue.type} />
                    <span className="key">{nameOf(issue)}</span>
                  </span>
                </td>
                <th scope="row">
                  <Link to={linkTo(issue.number)} dir="auto">
                    {issue.title}
                  </Link>
                </th>
                <td>
                  <Pick
                    aria-label={`${t('fields.statusId')}: ${nameOf(issue)}`}
                    disabled={!isWriter}
                    value={issue.statusId}
                    options={steps}
                    onPick={(statusId) => change([issue], { statusId })}
                  />
                </td>
                <td>
                  <Pick
                    aria-label={`${t('fields.priority')}: ${nameOf(issue)}`}
                    disabled={!isWriter}
                    mark={<PriorityMark priority={issue.priority} />}
                    value={String(issue.priority)}
                    options={priorities}
                    onPick={(value) => change([issue], { priority: Number(value) })}
                  />
                </td>
                <td>
                  <Pick
                    aria-label={`${t('fields.assigneeId')}: ${nameOf(issue)}`}
                    disabled={!isWriter}
                    mark={<Face person={project.people.find(({ id }) => id === issue.assigneeId)} isSilent />}
                    value={issue.assigneeId ?? ''}
                    options={people}
                    onPick={(id) => change([issue], { assigneeId: id || null })}
                  />
                </td>
                <td dir="auto">{project.sprints.find(({ id }) => id === issue.sprintId)?.name}</td>
                <td>{issue.points}</td>
                <td>
                  <DueMark issue={issue} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Conditional.If condition={!shown.length}>
          <p className="nothing">{t('list.none')}</p>
        </Conditional.If>
        <Conditional.If condition={shown.length > most}>
          <button type="button" className="btn is-quiet" onClick={() => setMost(most + PAGE)}>
            {t('list.more', { count: Math.min(PAGE, shown.length - most) })}
          </button>
        </Conditional.If>
      </div>
      <ConfirmDialog
        open={isRemoving}
        onOpenChange={setIsRemoving}
        tone="danger"
        title={t('many.removing', { count: own.length })}
        description={t('issue.removeText')}
        confirmLabel={t('remove')}
        onConfirm={handleRemove}
      />
    </div>
  );
};
