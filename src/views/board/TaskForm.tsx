import { type FC, type FormEvent, useId, useState } from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';

import type { Board } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { LONGEST, MOST } from '@constants';
import { cn, findTask } from '@utils';

import { FIELD } from './field';
import { type Line, LineList } from './LineList';
import { PillButton } from './PillButton';
import { StatusSelect } from './StatusSelect';
import { TextField } from './TextField';
import type { SaveChange } from './types';

type TaskFormProps = { board: Board; taskId?: string; isSaving: boolean; onSave: SaveChange };

const blank = (): Line => ({ id: crypto.randomUUID(), text: '' });

/** A new task, or one being edited. */
export const TaskForm: FC<TaskFormProps> = ({ board, taskId, isSaving, onSave }) => {
  const { t } = useAppTranslation('boards');
  const id = useId();
  const [placed] = useState(() => (taskId ? findTask([board], taskId) : null));
  const [title, setTitle] = useState(placed?.task.title ?? '');
  const [description, setDescription] = useState(placed?.task.description ?? '');
  const [lines, setLines] = useState<Line[]>(
    () => placed?.task.subtasks.map((subtask) => ({ id: subtask.id, text: subtask.title })) ?? [blank(), blank()],
  );
  const [columnId, setColumnId] = useState(placed?.column.id ?? board.columns[0]?.id ?? '');
  const [isTried, setIsTried] = useState(false);

  const titleError = title.trim() ? undefined : t('form.empty');
  const lineErrors = Object.fromEntries(lines.filter(({ text }) => !text.trim()).map((line) => [line.id, t('form.empty')]));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setIsTried(true);
    if (titleError || Object.keys(lineErrors).length > 0) {
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
      return;
    }
    const isDone = (lineId: string) => placed?.task.subtasks.find((subtask) => subtask.id === lineId)?.isDone ?? false;
    onSave({
      type: 'saveTask',
      columnId,
      task: {
        id: taskId ?? crypto.randomUUID(),
        title: title.trim(),
        description: description.trim(),
        subtasks: lines.map((line) => ({ id: line.id, title: line.text.trim(), isDone: isDone(line.id) })),
      },
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <DialogPrimitive.Title className="type-l text-fg">{t(placed ? 'form.editTask' : 'form.addTask')}</DialogPrimitive.Title>
      <TextField
        id={`${id}-title`}
        label={t('form.title')}
        placeholder={t('form.titleHint')}
        value={title}
        maxLength={LONGEST.title}
        error={isTried ? titleError : undefined}
        onChange={(event) => setTitle(event.target.value)}
      />
      <div>
        <label htmlFor={`${id}-description`} className="type-tag text-label mb-2 block">
          {t('form.description')}
        </label>
        <textarea
          id={`${id}-description`}
          placeholder={t('form.descriptionHint')}
          value={description}
          maxLength={LONGEST.description}
          onChange={(event) => setDescription(event.target.value)}
          className={cn(FIELD, 'block h-28 resize-y py-2')}
        />
      </div>
      <LineList
        label={t('form.subtasks')}
        addLabel={t('form.addSubtask')}
        hints={[t('form.subtaskHint1'), t('form.subtaskHint2')]}
        lines={lines}
        errors={isTried ? lineErrors : {}}
        longest={LONGEST.title}
        most={MOST.subtasks}
        onChange={setLines}
      />
      <div>
        <label htmlFor={`${id}-status`} className="type-tag text-label mb-2 block">
          {t('form.status')}
        </label>
        <StatusSelect id={`${id}-status`} columns={board.columns} value={columnId} onChange={setColumnId} />
      </div>
      <PillButton type="submit" disabled={isSaving}>
        {t(placed ? 'form.save' : 'form.create')}
      </PillButton>
    </form>
  );
};
