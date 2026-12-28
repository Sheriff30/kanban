import type { FC } from 'react';

import * as SelectPrimitive from '@radix-ui/react-select';

import type { Column } from '@app-types';

import { ChevronIcon } from '@assets/icons';

type StatusSelectProps = { id: string; columns: Column[]; value: string; onChange: (columnId: string) => void };

/** Which column a task is in. */
export const StatusSelect: FC<StatusSelectProps> = ({ id, columns, value, onChange }) => (
  <SelectPrimitive.Root value={value} onValueChange={onChange}>
    <SelectPrimitive.Trigger
      id={id}
      className="type-body text-fg border-border-strong hover:border-brand focus-visible:border-brand data-[state=open]:border-brand flex h-10 w-full cursor-pointer items-center justify-between rounded-sm border px-4 outline-none"
    >
      <SelectPrimitive.Value />
      <ChevronIcon className="text-brand" />
    </SelectPrimitive.Trigger>
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position="popper"
        sideOffset={8}
        className="bg-menu shadow-popup rounded-panel z-60 w-(--radix-select-trigger-width) overflow-hidden py-3"
      >
        <SelectPrimitive.Viewport>
          {columns.map((column) => (
            <SelectPrimitive.Item
              key={column.id}
              value={column.id}
              className="type-body text-fg-muted data-[highlighted]:text-fg data-[state=checked]:text-fg flex min-h-7.75 cursor-pointer items-center px-4 outline-none"
            >
              <SelectPrimitive.ItemText>
                <bdi>{column.name}</bdi>
              </SelectPrimitive.ItemText>
            </SelectPrimitive.Item>
          ))}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  </SelectPrimitive.Root>
);
