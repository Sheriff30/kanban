import type { FC } from 'react';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

import type { Column } from '@app-types';

import { COLUMN_DOTS } from '@constants';
import { cn } from '@utils';

import { TaskCard } from './TaskCard';

type BoardColumnProps = { column: Column; index: number; onOpen: (taskId: string) => void };

export const BoardColumn: FC<BoardColumnProps> = ({ column, index, onOpen }) => {
  const { setNodeRef } = useDroppable({ id: column.id });
  const { name, tasks } = column;

  return (
    <section aria-labelledby={`${column.id}-name`} className="flex w-70 shrink-0 flex-col gap-6">
      <h2 id={`${column.id}-name`} className="type-s text-fg-muted flex items-center gap-3 uppercase">
        <span aria-hidden className={cn('size-3.75 shrink-0 rounded-full', COLUMN_DOTS[index % COLUMN_DOTS.length])} />
        <span className="truncate">
          <bdi>{name}</bdi> ({tasks.length})
        </span>
      </h2>
      <SortableContext items={tasks.map(({ id }) => id)} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          className={cn(
            'flex grow flex-col gap-5 pb-12',
            tasks.length === 0 && 'border-border-strong rounded-panel border-2 border-dashed',
          )}
        >
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onOpen={() => onOpen(task.id)} />
          ))}
        </ul>
      </SortableContext>
    </section>
  );
};
