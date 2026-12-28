import type { FC, ReactNode } from 'react';

type BoardNoticeProps = { title: string; children?: ReactNode };

/** The middle of the page, when there are no columns to show in it. */
export const BoardNotice: FC<BoardNoticeProps> = ({ title, children }) => (
  <section className="flex h-full flex-col items-center justify-center gap-6 p-4 text-center">
    <h2 className="type-l text-fg-muted max-w-124">{title}</h2>
    <div className="desktop:mt-2 flex flex-wrap justify-center gap-4 empty:hidden">{children}</div>
  </section>
);
