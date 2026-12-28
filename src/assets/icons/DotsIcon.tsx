import type { ComponentProps, FC } from 'react';

const DotsIcon: FC<ComponentProps<'svg'>> = (props) => (
  <svg width="5" height="20" viewBox="0 0 5 20" fill="currentColor" aria-hidden {...props}>
    <circle cx="2.308" cy="2.308" r="2.308" />
    <circle cx="2.308" cy="10" r="2.308" />
    <circle cx="2.308" cy="17.692" r="2.308" />
  </svg>
);

export default DotsIcon;
