import { type FC, type FormEvent, useId, useState } from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';

import { Conditional } from '@components/utils';

import type { Board } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { LONGEST, MOST } from '@constants';

import { type Line, LineList } from './LineList';
import { PillButton } from './PillButton';
import { TextField } from './TextField';
import type { SaveChange } from './types';

type BoardFormProps = { board?: Board; isSaving: boolean; onSave: SaveChange };

/** A new board, or one being edited. */
export const BoardForm: FC<BoardFormProps> = ({ board, isSaving, onSave }) => {
  const { t } = useAppTranslation('boards');
  const id = useId();
  const [name, setName] = useState(board?.name ?? '');
  const [lines, setLines] = useState<Line[]>(
    () =>
      board?.columns.map((column) => ({ id: column.id, text: column.name })) ??
      [t('form.todo'), t('form.doing')].map((text) => ({ id: crypto.randomUUID(), text })),
  );
  const [isTried, setIsTried] = useState(false);

  const nameError = name.trim() ? undefined : t('form.empty');
  const lineErrors: Record<string, string> = {};
  lines.forEach((line, index) => {
    const text = line.text.trim();
    if (!text) lineErrors[line.id] = t('form.empty');
    else if (lines.slice(0, index).some((earlier) => earlier.text.trim() === text)) lineErrors[line.id] = t('form.used');
  });
  const losing = (board?.columns ?? [])
    .filter((column) => !lines.some((line) => line.id === column.id))
    .reduce((sum, { tasks }) => sum + tasks.length, 0);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setIsTried(true);
    if (nameError || Object.keys(lineErrors).length > 0) {
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
      return;
    }
    onSave({
      type: 'saveBoard',
      board: {
        id: board?.id ?? crypto.randomUUID(),
        name: name.trim(),
        columns: lines.map((line) => ({ id: line.id, name: line.text.trim() })),
      },
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <DialogPrimitive.Title className="type-l text-fg">{t(board ? 'form.editBoard' : 'form.addBoard')}</DialogPrimitive.Title>
      <TextField
        id={`${id}-name`}
        label={t('form.name')}
        placeholder={t('form.nameHint')}
        value={name}
        maxLength={LONGEST.name}
        error={isTried ? nameError : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <LineList
        label={t('form.columns')}
        addLabel={t('form.addColumn')}
        hints={[t('form.columnHint')]}
        lines={lines}
        errors={isTried ? lineErrors : {}}
        longest={LONGEST.name}
        most={MOST.columns}
        onChange={setLines}
      />
      <Conditional.If condition={losing > 0}>
        <p role="status" className="type-body text-danger -my-2">
          {t('form.losing', { count: losing })}
        </p>
      </Conditional.If>
      <PillButton type="submit" disabled={isSaving}>
        {t(board ? 'form.save' : 'form.createBoard')}
      </PillButton>
    </form>
  );
};
