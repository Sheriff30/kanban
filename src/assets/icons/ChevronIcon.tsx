import type { ComponentProps, FC } from 'react';

const ChevronIcon: FC<ComponentProps<'svg'>> = (props) => (
  <svg width="10" height="7" viewBox="0 0 10 7" fill="currentColor" aria-hidden {...props}>
    <path stroke="currentColor" strokeWidth="2" fill="none" d="m1 1 4 4 4-4" />
  </svg>
);

export default ChevronIcon;
