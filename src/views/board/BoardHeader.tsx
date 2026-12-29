import { type FC, useState } from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';

import { Conditional } from '@components/utils';

import type { Board } from '@app-types';

import { useAppTranslation } from '@hooks/shared';

import { ChevronIcon, KanbanLogo, KanbanMark, PlusIcon } from '@assets/icons';
import { cn } from '@utils';

import { AccountMenu } from './AccountMenu';
import { BoardList } from './BoardList';
import { MoreMenu } from './MoreMenu';
import { PillButton } from './PillButton';
import { ThemeSwitch } from './ThemeSwitch';
import type { Panel } from './types';

type BoardHeaderProps = { boards: Board[]; board?: Board; isSidebarHidden: boolean; onOpen: (panel: Panel) => void };

/** The open board's name and what can be done to it. On a phone, the name also opens the list of boards. */
export const BoardHeader: FC<BoardHeaderProps> = ({ boards, board, isSidebarHidden, onOpen }) => {
  const { t } = useAppTranslation('boards');
  const [isListOpen, setIsListOpen] = useState(false);
  const canAdd = !!board?.columns.length;
  const name = board?.name ?? t('title');
  const handleTask = () => onOpen({ kind: 'taskForm' });
  const handleNew = () => {
    setIsListOpen(false);
    onOpen({ kind: 'boardForm', isNew: true });
  };

  return (
    <header className="bg-surface border-border tablet:h-20.25 desktop:h-24.25 tablet:ps-6 tablet:pe-6 desktop:pe-8 tablet:border-b relative flex h-16 shrink-0 items-center ps-4 pe-4">
      <Conditional.If condition={isSidebarHidden}>
        <div className="max-tablet:hidden text-fg border-border desktop:me-8 me-6 flex h-full shrink-0 items-center self-stretch border-e pe-6">
          <KanbanLogo role="img" aria-hidden={false} aria-label={t('title')} />
        </div>
      </Conditional.If>

      <h1 className="type-xl text-fg max-tablet:hidden min-w-0 grow truncate">
        <bdi>{name}</bdi>
      </h1>

      <KanbanMark className="text-brand tablet:hidden me-4 shrink-0" />
      <DialogPrimitive.Root open={isListOpen} onOpenChange={setIsListOpen}>
        <DialogPrimitive.Trigger className="type-xl text-fg focus-ring tablet:hidden flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-sm text-start">
          <bdi className="truncate">{name}</bdi>
          <ChevronIcon className={cn('text-brand shrink-0', isListOpen && 'rotate-180')} />
        </DialogPrimitive.Trigger>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="bg-overlay tablet:hidden fixed inset-x-0 top-16 bottom-0 z-40" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="bg-surface shadow-popup rounded-panel tablet:hidden fixed inset-x-0 top-20 z-50 mx-auto flex max-h-3/4 w-66 flex-col pt-4 pb-4 outline-none"
          >
            <DialogPrimitive.Title className="sr-only">{t('switch')}</DialogPrimitive.Title>
            <div className="board-scroll min-h-0 overflow-y-auto pb-4">
              <BoardList boards={boards} currentId={board?.id} onPick={() => setIsListOpen(false)} onNew={handleNew} />
            </div>
            <ThemeSwitch className="ms-4 me-3.25 shrink-0" />
            <p lang="en" dir="ltr" className="text-fg-muted mt-4 px-4 text-center text-xs">
              Made with love by Sherif Fouad
            </p>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="tablet:gap-6 ms-auto flex shrink-0 items-center gap-3 ps-3">
        <AccountMenu />
        <PillButton size="large" disabled={!canAdd} onClick={handleTask} className="max-tablet:hidden">
          + {t('addTask')}
        </PillButton>
        <PillButton disabled={!canAdd} aria-label={t('addTask')} onClick={handleTask} className="tablet:hidden h-8 w-12 px-0">
          <PlusIcon />
        </PillButton>
        <Conditional.If condition={!!board}>
          <MoreMenu
            label={t('boardMenu')}
            edit={t('board.edit')}
            remove={t('board.delete')}
            onEdit={() => onOpen({ kind: 'boardForm', isNew: false })}
            onRemove={() => onOpen({ kind: 'deleteBoard' })}
            className="tablet:h-9 tablet:w-5.25 tablet:-m-2 -my-2 -me-2 h-8 w-5 p-2"
          />
        </Conditional.If>
      </div>
    </header>
  );
};
