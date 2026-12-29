import type { FC } from 'react';

import type { Board } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { HideIcon, KanbanLogo } from '@assets/icons';

import { BoardList } from './BoardList';
import { ThemeSwitch } from './ThemeSwitch';

type SidebarProps = { boards: Board[]; currentId?: string; onNew: () => void; onHide: () => void };

export const Sidebar: FC<SidebarProps> = ({ boards, currentId, onNew, onHide }) => {
  const { t } = useAppTranslation('boards');

  return (
    <aside className="bg-surface border-border max-tablet:hidden desktop:w-75 flex w-65.25 shrink-0 flex-col border-e pb-8">
      <div className="text-fg desktop:ps-8.5 ps-6.5 pt-8 pb-13.5">
        <KanbanLogo role="img" aria-hidden={false} aria-label={t('title')} />
      </div>
      <div className="board-scroll min-h-0 grow overflow-y-auto pb-4">
        <BoardList boards={boards} currentId={currentId} onNew={onNew} />
      </div>
      <ThemeSwitch className="desktop:ms-6 desktop:me-6 mx-3.25 shrink-0" />
      <button
        type="button"
        onClick={onHide}
        className="type-m text-fg-muted hover:bg-row-hover hover:text-brand focus-ring desktop:gap-3.75 desktop:ps-7.75 me-6 mt-2 flex h-12 shrink-0 cursor-pointer items-center gap-2.5 rounded-e-full ps-6 transition-colors"
      >
        <HideIcon className="rtl:-scale-x-100" />
        {t('hide')}
      </button>
      <p lang="en" dir="ltr" className="text-fg-muted mt-4 px-4 text-center text-xs">
        Made with love by Sherif Fouad
      </p>
    </aside>
  );
};
