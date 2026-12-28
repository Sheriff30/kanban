import { type FC, useRef, useState } from 'react';

import { Conditional } from '@components/utils';

import { useAppTranslation } from '@hooks/shared';

import { CrossIcon } from '@assets/icons';
import { cn } from '@utils';

import { FIELD, FIELD_WRONG } from './field';
import { PillButton } from './PillButton';

export type Line = { id: string; text: string };

type LineListProps = {
  label: string;
  addLabel: string;
  hints: readonly string[];
  lines: Line[];
  errors: Record<string, string>;
  longest: number;
  most: number;
  onChange: (lines: Line[]) => void;
};

/** Short texts, one to a line, to add to and take from: a task's subtasks, a board's columns. */
export const LineList: FC<LineListProps> = ({ label, addLabel, hints, lines, errors, longest, most, onChange }) => {
  const { t } = useAppTranslation('boards');
  const listRef = useRef<HTMLFieldSetElement>(null);
  /** The line just added, to start typing in at once. */
  const [addedId, setAddedId] = useState<string>();

  const handleText = (id: string, text: string) => onChange(lines.map((line) => (line.id === id ? { ...line, text } : line)));
  const handleRemove = (id: string) => {
    onChange(lines.filter((line) => line.id !== id));
    listRef.current?.querySelector<HTMLElement>('[data-add]')?.focus();
  };
  const handleAdd = () => {
    const id = crypto.randomUUID();
    setAddedId(id);
    onChange([...lines, { id, text: '' }]);
  };

  return (
    <fieldset ref={listRef}>
      <legend className="type-tag text-label mb-2">{label}</legend>
      <ul className="flex flex-col gap-3">
        {lines.map(({ id, text }, index) => (
          <li key={id} className="relative flex items-center gap-4">
            <input
              autoFocus={id === addedId}
              value={text}
              maxLength={longest}
              aria-label={`${label} ${index + 1}`}
              aria-invalid={!!errors[id]}
              aria-describedby={errors[id] ? `${id}-error` : undefined}
              placeholder={hints[index % hints.length]}
              onChange={(event) => handleText(id, event.target.value)}
              className={cn(FIELD, 'min-w-0 grow', errors[id] && FIELD_WRONG, errors[id] && 'pe-30')}
            />
            <Conditional.If condition={!!errors[id]}>
              <span id={`${id}-error`} role="alert" className="type-body text-danger pointer-events-none absolute end-12">
                {errors[id]}
              </span>
            </Conditional.If>
            <button
              type="button"
              aria-label={text.trim() ? t('form.remove', { name: text }) : t('form.removeBlank')}
              onClick={() => handleRemove(id)}
              className={cn(
                'text-fg-muted hover:text-danger focus-ring after:-inset-3 relative cursor-pointer rounded-xs transition-colors after:absolute',
                errors[id] && 'text-danger',
              )}
            >
              <CrossIcon />
            </button>
          </li>
        ))}
      </ul>
      <PillButton
        data-add
        look="soft"
        disabled={lines.length >= most}
        onClick={handleAdd}
        className={cn('w-full', lines.length > 0 && 'mt-3')}
      >
        + {addLabel}
      </PillButton>
    </fieldset>
  );
};
