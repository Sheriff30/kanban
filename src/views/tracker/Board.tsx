import { type CSSProperties, type FC, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { Conditional } from '@components/utils';

import type { Issue, Status } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { cn, type GroupBy, type Lane, lanesOf, rankBetween } from '@utils';

import { useMoveIssue } from '@hooks/mutations';

import { IssueCard } from './IssueCard';
import { Face, PriorityMark, TypeMark } from './marks';
import { AddIssue } from './NewIssue';
import { Pick } from './Pick';
import { useProject } from './ProjectContext';
import { SprintLine } from './SprintLine';
import { Given } from './Given';

const GROUPS: GroupBy[] = ['none', 'assignee', 'epic', 'priority'];
/** Work that has been done for longer than this leaves a board that has no sprints to clear it. */
const KEEP_DONE_MS = 14 * 86_400_000;

const Card: FC<{ issue: Issue; isFixed: boolean }> = ({ issue, isFixed }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: issue.id, disabled: isFixed });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      role="listitem"
      tabIndex={-1}
    >
      <IssueCard issue={issue} isHeld={isDragging} />
    </li>
  );
};

const Cell: FC<{ id: string; status: Status; lane: Lane; issues: Issue[]; isFixed: boolean; sprintId: string | null }> = ({
  id,
  status,
  lane,
  issues,
  isFixed,
  sprintId,
}) => {
  const { t } = useAppTranslation('tracker');
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div className={cn('cell', isOver && 'is-over')} ref={setNodeRef}>
      <SortableContext id={id} items={issues.map((issue) => issue.id)} strategy={verticalListSortingStrategy}>
        <ul aria-label={status.name}>
          {issues.map((issue) => (
            <Card key={issue.id} issue={issue} isFixed={isFixed} />
          ))}
        </ul>
      </SortableContext>
      <Conditional.If condition={!isFixed}>
        <AddIssue name={status.name} defaults={{ ...lane.changes, statusId: status.id, sprintId }} />
      </Conditional.If>
    </div>
  );
};

const LaneName: FC<{ lane: Lane }> = ({ lane }) => {
  const { t } = useAppTranslation('tracker');
  if (lane.epic)
    return (
      <>
        <TypeMark type="epic" />
        <bdi>{lane.epic.title}</bdi>
      </>
    );
  if (lane.priority)
    return (
      <>
        <PriorityMark priority={lane.priority} />
        {t(`priorities.${['', 'lowest', 'low', 'medium', 'high', 'urgent'][lane.priority]}`)}
      </>
    );
  if (lane.id === 'none') return t('noEpic');
  return (
    <>
      <Face person={lane.person} isSilent />
      <bdi>{lane.person?.name ?? t('nobody')}</bdi>
    </>
  );
};

/** Where an issue is, by cell. Kept apart from the project while one is being dragged. */
type Places = Record<string, string[]>;

export const Board: FC = () => {
  const { t } = useAppTranslation('tracker');
  const { slug, project, shown, isWriter } = useProject();
  const { mutate: move } = useMoveIssue(slug);
  const [params, setParams] = useSearchParams();
  const by = GROUPS.find((group) => group === params.get('by')) ?? 'none';
  const [held, setHeld] = useState<Issue | null>(null);
  const [places, setPlaces] = useState<Places | null>(null);
  // A mouse drags at once; a finger holds first, so that a swipe still scrolls.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  // The moment the board was opened: what counts as done long ago doesn't change while it is looked at.
  const [openedAt] = useState(() => Date.now());
  const { statuses, sprints } = project;
  const sprint = sprints.find(({ state }) => state === 'active');
  const issues = useMemo(() => {
    return shown
      .filter(
        (issue) =>
          issue.type !== 'epic' &&
          (sprint ? issue.sprintId === sprint.id : !issue.doneAt || openedAt - Date.parse(issue.doneAt) < KEEP_DONE_MS),
      )
      .toSorted((a, b) => a.rank - b.rank);
  }, [shown, sprint, openedAt]);
  const lanes = lanesOf(project, issues, by);
  const byId = new Map(project.issues.map((issue) => [issue.id, issue]));
  const cellOf = (lane: Lane, status: Status) => `${lane.id}|${status.id}`;
  const natural = (): Places =>
    Object.fromEntries(
      lanes.flatMap((lane) =>
        statuses.map((status) => [cellOf(lane, status), lane.issues.filter(({ statusId }) => statusId === status.id).map(({ id }) => id)]),
      ),
    );
  const now = places ?? natural();
  const homeOf = (all: Places, id: string) => (id in all ? id : Object.keys(all).find((cell) => all[cell]?.includes(id)));

  const handleOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const all = places ?? natural();
    const from = homeOf(all, String(active.id));
    const to = homeOf(all, String(over.id));
    if (!from || !to || from === to) return;
    const target = all[to] ?? [];
    const at = target.indexOf(String(over.id));
    const isBelow = !!active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
    setPlaces({
      ...all,
      [from]: (all[from] ?? []).filter((id) => id !== active.id),
      [to]: target.toSpliced(at < 0 ? target.length : at + (isBelow ? 1 : 0), 0, String(active.id)),
    });
  };
  const handleEnd = ({ active, over }: DragEndEvent) => {
    const all = places ?? natural();
    setHeld(null);
    setPlaces(null);
    const issue = byId.get(String(active.id));
    const cell = over && homeOf(all, String(over.id));
    if (!issue || !cell) return;
    const [laneId, statusId] = cell.split('|');
    const lane = lanes.find(({ id }) => id === laneId);
    const list = (all[cell] ?? []).filter((id) => id !== issue.id);
    const overAt = (all[cell] ?? []).indexOf(String(over.id));
    const at = overAt < 0 ? (over.id === cell ? (all[cell] ?? []).indexOf(issue.id) : list.length) : overAt;
    const place = at < 0 ? list.length : at;
    const [after, before] = [byId.get(list[place - 1] ?? ''), byId.get(list[place] ?? '')];
    const isMoved =
      issue.statusId !== statusId ||
      (natural()[cell] ?? []).indexOf(issue.id) !== place ||
      laneId !== lanes.find((each) => each.issues.includes(issue))?.id;
    if (!lane || !isMoved) return;
    move({ id: issue.id, after: after?.id, before: before?.id, changes: { ...lane.changes, statusId }, rank: rankBetween(after, before) });
  };

  const handleCancel = () => {
    setHeld(null);
    setPlaces(null);
  };
  return (
    <div className="board-page">
      <div className="view-bar">
        <Given value={sprint}>{(running) => <SprintLine sprint={running} />}</Given>
        <Conditional.If condition={!sprint}>
          <p className="hint">{t('board.noSprint')}</p>
        </Conditional.If>
        <span className="grow" />
        <Pick
          aria-label={t('group.name')}
          value={by}
          options={GROUPS.map((group) => ({ value: group, label: t(`group.${group}`) }))}
          onPick={(group) =>
            setParams(
              (before) => {
                const next = new URLSearchParams(before);
                if (group === 'none') next.delete('by');
                else next.set('by', group);
                return next;
              },
              { replace: true },
            )
          }
        />
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={({ active }) => setHeld(byId.get(String(active.id)) ?? null)}
        onDragOver={handleOver}
        onDragEnd={handleEnd}
        onDragCancel={handleCancel}
      >
        <div className="board" style={{ '--steps': statuses.length } as CSSProperties}>
          <div className="steps">
            {statuses.map((status) => {
              const own = issues.filter(({ statusId }) => statusId === status.id);
              const isOver = status.wip !== null && own.length > status.wip;
              return (
                <h2 key={status.id} className={cn(isOver && 'is-over')}>
                  <span className={cn('dot', `is-${status.category}`)} aria-hidden />
                  <bdi>{status.name}</bdi>
                  <span className="count" title={isOver ? t('board.over', { count: status.wip ?? 0 }) : undefined}>
                    {own.length}
                    {status.wip !== null && `/${status.wip}`}
                  </span>
                </h2>
              );
            })}
          </div>
          {lanes.map((lane) => (
            <section key={lane.id} aria-label={lane.epic?.title ?? lane.person?.name}>
              <Conditional.If condition={by !== 'none'}>
                <h3 className="lane">
                  <LaneName lane={lane} />
                  <span className="count">{lane.issues.length}</span>
                </h3>
              </Conditional.If>
              <div className="cells">
                {statuses.map((status) => {
                  const id = cellOf(lane, status);
                  return (
                    <Cell
                      key={id}
                      id={id}
                      status={status}
                      lane={lane}
                      isFixed={!isWriter}
                      sprintId={sprint?.id ?? null}
                      issues={(now[id] ?? []).flatMap((each) => byId.get(each) ?? [])}
                    />
                  );
                })}
              </div>
            </section>
          ))}
          <Conditional.If condition={!lanes.length}>
            <p className="nothing">{t('board.none')}</p>
          </Conditional.If>
        </div>
        <DragOverlay dropAnimation={null}>
          <Given value={held}>{(held) => <IssueCard issue={held} isLifted />}</Given>
        </DragOverlay>
      </DndContext>
    </div>
  );
};
