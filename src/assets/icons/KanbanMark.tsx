import type { ComponentProps, FC } from 'react';

const KanbanMark: FC<ComponentProps<'svg'>> = (props) => (
  <svg width="24" height="25" viewBox="0 0 24 25" fill="currentColor" aria-hidden {...props}>
    <rect width="6" height="25" rx="2" />
    <rect opacity=".75" x="9" width="6" height="25" rx="2" />
    <rect opacity=".5" x="18" width="6" height="25" rx="2" />
  </svg>
);

export default KanbanMark;
