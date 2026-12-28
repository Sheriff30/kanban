import { type FC, useState } from 'react';

import {
  type Announcements,
  closestCorners,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

import type { Board } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { applyChange, findTask } from '@utils';

import { BoardColumn } from './BoardColumn';
import { Card } from './TaskCard';
import type { SaveChange } from './types';

type BoardColumnsProps = { board: Board; onOpenTask: (taskId: string) => void; onNewColumn: () => void; onChange: SaveChange };

type Move = { taskId: string; columnId: string; index: number };

/** The columns side by side. A task goes wherever it is dragged: by mouse, by a long press, or by keyboard. */
export const BoardColumns: FC<BoardColumnsProps> = ({ board, onOpenTask, onNewColumn, onChange }) => {
  const { t } = useAppTranslation('boards');
  const [heldId, setHeldId] = useState<string | null>(null);
  /** Where the held task would land in another column. */
  const [move, setMove] = useState<Move | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    // Enter opens the task, so only Space picks it up.
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  const [shown = board] = move ? applyChange([board], { type: 'moveTask', ...move }) : [board];
  const held = findTask([board], heldId ?? '');

  /** The place an id stands for: a task's own, or the end of a column. */
  const placeOf = (id: UniqueIdentifier) => {
    const task = findTask([shown], String(id));
    if (task) return { columnId: task.column.id, name: task.column.name, index: task.index };
    const column = shown.columns.find((candidate) => candidate.id === id);
    return column ? { columnId: column.id, name: column.name, index: column.tasks.length } : null;
  };

  const handleOver = ({ active, over }: DragOverEvent) => {
    const from = placeOf(active.id);
    const to = over && placeOf(over.id);
    if (!from || !to || from.columnId === to.columnId) return;
    const isBelow = !!active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
    const isTask = over.id !== to.columnId;
    setMove({ taskId: String(active.id), columnId: to.columnId, index: to.index + (isTask && isBelow ? 1 : 0) });
  };
  const handleLeave = () => {
    setHeldId(null);
    setMove(null);
  };
  const handleEnd = ({ active, over }: DragEndEvent) => {
    const from = findTask([board], String(active.id));
    const now = placeOf(active.id);
    const to = over && placeOf(over.id);
    handleLeave();
    if (!from || !now || !to) return;
    // Over its own column's empty part, it stays where it already shows.
    const index = to.columnId === now.columnId && over.id !== to.columnId ? to.index : now.index;
    if (now.columnId === from.column.id && index === from.index) return;
    onChange({ type: 'moveTask', taskId: from.task.id, columnId: now.columnId, index });
  };

  const titleOf = (id: UniqueIdentifier) => findTask([board], String(id))?.task.title ?? '';
  const announcements: Announcements = {
    onDragStart: ({ active }) => t('drag.up', { task: titleOf(active.id) }),
    onDragOver: ({ active, over }) => (over ? t('drag.over', { task: titleOf(active.id), column: placeOf(over.id)?.name }) : undefined),
    onDragEnd: ({ active, over }) => t('drag.down', { task: titleOf(active.id), column: placeOf(over?.id ?? active.id)?.name }),
    onDragCancel: ({ active }) => t('drag.cancel', { task: titleOf(active.id) }),
  };

  const heldCard = () => {
    if (!held) return null;
    return <Card task={held.task} className="shadow-popup rotate-2 cursor-grabbing" />;
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t('drag.help') } }}
      onDragStart={({ active }) => setHeldId(String(active.id))}
      onDragOver={handleOver}
      onDragEnd={handleEnd}
      onDragCancel={handleLeave}
    >
      <div className="tablet:p-6 tablet:pt-5.75 desktop:pt-6 flex min-h-full w-max gap-6 p-4 pt-6">
        {shown.columns.map((column, index) => (
          <BoardColumn key={column.id} column={column} index={index} onOpen={onOpenTask} />
        ))}
        <button
          type="button"
          onClick={onNewColumn}
          className="well type-big text-fg-muted hover:text-brand focus-ring rounded-sheet mt-9.75 mb-6.5 w-70 shrink-0 cursor-pointer transition-colors"
        >
          + {t('board.newColumn')}
        </button>
      </div>
      <DragOverlay>{heldCard()}</DragOverlay>
    </DndContext>
  );
};
