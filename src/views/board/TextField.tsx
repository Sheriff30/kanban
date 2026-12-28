import type { ComponentProps, FC } from 'react';

import { Conditional } from '@components/utils';

import { cn } from '@utils';

import { FIELD, FIELD_WRONG } from './field';

type TextFieldProps = ComponentProps<'input'> & { id: string; label: string; error?: string };

export const TextField: FC<TextFieldProps> = ({ id, label, error, ...props }) => (
  <div>
    <label htmlFor={id} className="type-tag text-label mb-2 block">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(FIELD, error && FIELD_WRONG, error && 'pe-30')}
        {...props}
      />
      <Conditional.If condition={!!error}>
        <span id={`${id}-error`} role="alert" className="type-body text-danger pointer-events-none absolute end-4 top-2">
          {error}
        </span>
      </Conditional.If>
    </div>
  </div>
);
