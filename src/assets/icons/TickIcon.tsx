import type { ComponentProps, FC } from 'react';

const TickIcon: FC<ComponentProps<'svg'>> = (props) => (
  <svg width="10" height="8" viewBox="0 0 10 8" fill="currentColor" aria-hidden {...props}>
    <path stroke="currentColor" strokeWidth="2" fill="none" d="m1.276 3.066 2.756 2.756 5-5" />
  </svg>
);

export default TickIcon;
