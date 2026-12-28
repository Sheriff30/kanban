import type { FC } from 'react';

import * as MenuPrimitive from '@radix-ui/react-dropdown-menu';

import { DotsIcon } from '@assets/icons';
import { cn } from '@utils';

type MoreMenuProps = {
  label: string;
  edit: string;
  remove: string;
  onEdit: () => void;
  onRemove: () => void;
  align?: 'center' | 'end';
  className?: string;
};

const ITEM = 'type-body data-[highlighted]:bg-hover flex h-10 cursor-pointer items-center px-4 outline-none';

/** The three dots: edit it, or delete it. */
export const MoreMenu: FC<MoreMenuProps> = ({ label, edit, remove, onEdit, onRemove, align = 'end', className }) => (
  <MenuPrimitive.Root modal={false}>
    <MenuPrimitive.Trigger
      aria-label={label}
      className={cn(
        'text-fg-muted hover:text-brand focus-ring flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors',
        className,
      )}
    >
      <DotsIcon className="h-full w-auto" />
    </MenuPrimitive.Trigger>
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        align={align}
        sideOffset={14}
        collisionPadding={16}
        className="bg-menu shadow-popup rounded-panel data-[state=open]:animate-in data-[state=open]:fade-in-0 z-50 w-48 py-1.75"
      >
        <MenuPrimitive.Item onSelect={onEdit} className={cn(ITEM, 'text-fg-muted')}>
          {edit}
        </MenuPrimitive.Item>
        <MenuPrimitive.Item onSelect={onRemove} className={cn(ITEM, 'text-danger')}>
          {remove}
        </MenuPrimitive.Item>
      </MenuPrimitive.Content>
    </MenuPrimitive.Portal>
  </MenuPrimitive.Root>
);
