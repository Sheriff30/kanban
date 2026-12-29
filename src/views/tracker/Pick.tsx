import type { ComponentProps, FC, ReactNode } from 'react';

import { cn } from '@utils';

type Props = Omit<ComponentProps<'select'>, 'onChange' | 'value'> & {
  value: string;
  options: { value: string; label: string }[];
  onPick: (value: string) => void;
  /** A picture of what is chosen, before it. */
  mark?: ReactNode;
};

/** One of a list. The browser's own control: it opens where a thumb can reach it, and a keyboard already knows it. */
export const Pick: FC<Props> = ({ value, options, onPick, mark, className, ...props }) => (
  <span className={cn('pick', className)}>
    {mark}
    <select {...props} value={value} onChange={({ target }) => onPick(target.value)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </span>
);
