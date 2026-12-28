import type { ComponentProps, FC } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@utils';

const pillVariants = cva(
  'focus-ring flex shrink-0 cursor-pointer items-center justify-center rounded-full whitespace-nowrap transition-colors disabled:pointer-events-none',
  {
    variants: {
      look: {
        brand: 'bg-brand hover:bg-brand-light text-white disabled:opacity-25',
        soft: 'bg-soft hover:bg-soft-hover text-brand disabled:opacity-50',
        danger: 'bg-danger hover:bg-danger-light text-white disabled:opacity-50',
      },
      size: { large: 'type-m h-12 px-6', small: 'type-body-strong h-10 px-4' },
    },
    defaultVariants: { look: 'brand', size: 'small' },
  },
);

type PillButtonProps = ComponentProps<'button'> & VariantProps<typeof pillVariants>;

/** The design's button, in its three colours and two sizes. */
export const PillButton: FC<PillButtonProps> = ({ look, size, className, type = 'button', ...props }) => (
  <button type={type} className={cn(pillVariants({ look, size }), className)} {...props} />
);
