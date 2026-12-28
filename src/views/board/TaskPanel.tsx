import { type FC, useId } from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';

import { Conditional } from '@components/utils';

import type { Board, Task } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { TickIcon } from '@assets/icons';
import { cn, countDone } from '@utils';

import { MoreMenu } from './MoreMenu';
import { StatusSelect } from './StatusSelect';
import type { SaveChange } from './types';

type TaskPanelProps = { board: Board; task: Task; columnId: string; onChange: SaveChange; onEdit: () => void; onDelete: () => void };

/** An open task: tick its subtasks off, or change its column. */
export const TaskPanel: FC<TaskPanelProps> = ({ board, task, columnId, onChange, onEdit, onDelete }) => {
  const { t } = useAppTranslation('boards');
  const id = useId();
  const { title, description, subtasks } = task;

  const handleTick = (subtaskId: string) =>
    onChange({
      type: 'saveTask',
      columnId,
      task: {
        ...task,
        subtasks: subtasks.map((subtask) => (subtask.id === subtaskId ? { ...subtask, isDone: !subtask.isDone } : subtask)),
      },
    });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4 pe-0.25">
        <DialogPrimitive.Title className="type-l text-fg own-direction tablet:max-w-96.75 grow break-words">{title}</DialogPrimitive.Title>
        <MoreMenu
          label={t('task.menu')}
          edit={t('task.edit')}
          remove={t('task.delete')}
          onEdit={onEdit}
          onRemove={onDelete}
          align="center"
          className="-m-2 h-9 w-5.25 p-2"
        />
      </div>
      <Conditional.If condition={!!description}>
        <DialogPrimitive.Description className="type-body text-fg-muted own-direction break-words whitespace-pre-line">
          {description}
        </DialogPrimitive.Description>
      </Conditional.If>
      <Conditional.If condition={subtasks.length > 0}>
        <fieldset>
          <legend className="type-tag text-label mb-4">{t('task.subtasks', { done: countDone(task), count: subtasks.length })}</legend>
          <ul className="flex flex-col gap-2">
            {subtasks.map((subtask) => (
              <li key={subtask.id}>
                <label className="bg-surface-sunken hover:bg-brand/25 flex min-h-10 cursor-pointer items-center gap-4 rounded-sm px-3 py-3.25 transition-colors">
                  <input type="checkbox" checked={subtask.isDone} onChange={() => handleTick(subtask.id)} className="peer sr-only" />
                  <span
                    aria-hidden
                    className="border-border-strong bg-surface peer-checked:bg-brand peer-checked:border-brand peer-focus-visible:outline-ring flex size-4 shrink-0 items-center justify-center rounded-xs border text-transparent outline-offset-2 peer-checked:text-white peer-focus-visible:outline-2"
                  >
                    <TickIcon />
                  </span>
                  <span className={cn('type-tag text-fg own-direction grow break-words', subtask.isDone && 'line-through opacity-50')}>
                    {subtask.title}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      </Conditional.If>
      <div>
        <label htmlFor={`${id}-status`} className="type-tag text-label mb-2 block">
          {t('task.status')}
        </label>
        <StatusSelect
          id={`${id}-status`}
          columns={board.columns}
          value={columnId}
          onChange={(next) => onChange({ type: 'saveTask', columnId: next, task })}
        />
      </div>
    </div>
  );
};
