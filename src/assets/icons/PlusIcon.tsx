import type { ComponentProps, FC } from 'react';

const PlusIcon: FC<ComponentProps<'svg'>> = (props) => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden {...props}>
    <path d="M7.368 12V7.344H12V4.632H7.368V0H4.656v4.632H0v2.712h4.656V12z" />
  </svg>
);

export default PlusIcon;
