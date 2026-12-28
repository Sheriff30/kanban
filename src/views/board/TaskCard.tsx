import type { ComponentProps, FC } from 'react';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import type { Task } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { cn, countDone } from '@utils';

type CardProps = ComponentProps<'button'> & { task: Task };

/** A task on the board. */
export const Card: FC<CardProps> = ({ task, className, ...props }) => {
  const { t } = useAppTranslation('boards');

  return (
    <button
      type="button"
      data-task={task.id}
      className={cn(
        'bg-surface shadow-card rounded-panel focus-ring group block w-full cursor-pointer touch-manipulation px-4 py-5.75 text-start select-none',
        className,
      )}
      {...props}
    >
      <span className="type-m text-fg group-hover:text-brand own-direction block break-words transition-colors">{task.title}</span>
      <span className="type-tag text-fg-muted mt-2 block">
        {t('card.subtasks', { done: countDone(task), count: task.subtasks.length })}
      </span>
    </button>
  );
};

/** The same, able to be picked up. */
export const TaskCard: FC<{ task: Task; onOpen: () => void }> = ({ task, onOpen }) => {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: task.id,
    attributes: { roleDescription: '' },
  });

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn(isDragging && 'opacity-30')}>
      <Card task={task} aria-describedby={attributes['aria-describedby']} onClick={onOpen} {...listeners} />
    </li>
  );
};
