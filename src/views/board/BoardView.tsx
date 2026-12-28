import { type FC, lazy, Suspense, useState } from 'react';

import { Skeleton } from '@components/ui';
import { Conditional } from '@components/utils';

import type { Board, BoardChange } from '@app-types';

import { useChangeBoardsMutation, useCopyBoardsMutation } from '@hooks/mutations';
import { useAppTranslation, useAuth, useToast } from '@hooks/shared';

import { readDemoBoards } from '@api/handlers/demoBoards';
import { ShowIcon } from '@assets/icons';
import { SIDEBAR_STORAGE_KEY } from '@constants';
import { getPersistentData, persistData } from '@utils';

import { BoardColumns } from './BoardColumns';
import { BoardHeader } from './BoardHeader';
import { BoardNotice } from './BoardNotice';
import { PillButton } from './PillButton';
import { Sidebar } from './Sidebar';
import type { Panel } from './types';

const BoardPanels = lazy(async () => ({ default: (await import('./BoardPanels')).BoardPanels }));

type BoardViewProps = { boards: Board[]; board?: Board; state: 'pending' | 'failed' | 'ready'; onRetry: () => void };

/** The whole window: the boards at the side, the open one's name above, its columns in the rest. */
export const BoardView: FC<BoardViewProps> = ({ boards, board, state, onRetry }) => {
  const { t } = useAppTranslation('boards');
  const { toast } = useToast();
  const { isAuthed } = useAuth();
  const change = useChangeBoardsMutation();
  const copy = useCopyBoardsMutation();
  // The panel stays in place while its dialog closes.
  const [panel, setPanel] = useState<Panel | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSidebarHidden, setIsSidebarHidden] = useState(() => getPersistentData<string>(SIDEBAR_STORAGE_KEY) === 'hidden');

  const handleOpen = (next: Panel) => {
    setPanel(next);
    setIsOpen(true);
  };
  const handleSidebar = (isHidden: boolean) => {
    setIsSidebarHidden(isHidden);
    try {
      persistData(SIDEBAR_STORAGE_KEY, isHidden ? 'hidden' : 'shown');
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  };
  const handleFailed = () => toast({ title: t('toast.failed'), tone: 'danger' });
  const handleChange = (next: BoardChange) => change.mutate(next, { onError: handleFailed });
  const handleBring = () =>
    copy.mutate(readDemoBoards(), { onSuccess: () => toast({ title: t('toast.brought'), tone: 'success' }), onError: handleFailed });

  const content = () => {
    if (state === 'pending') {
      return (
        <div className="tablet:p-6 flex gap-6 p-4">
          {['a', 'b', 'c'].map((key) => (
            <Skeleton key={key} className="rounded-panel mt-9.75 h-100 w-70 shrink-0" />
          ))}
        </div>
      );
    }
    if (state === 'failed') {
      return (
        <BoardNotice title={`${t('board.failedTitle')}. ${t('board.failedHint')}`}>
          <PillButton size="large" onClick={onRetry}>
            {t('board.retry')}
          </PillButton>
        </BoardNotice>
      );
    }
    if (!board) {
      return (
        <BoardNotice title={t('board.none')}>
          <PillButton size="large" onClick={() => handleOpen({ kind: 'boardForm', isNew: true })}>
            + {t('newBoard')}
          </PillButton>
          <Conditional.If condition={isAuthed}>
            <PillButton size="large" look="soft" disabled={copy.isPending} onClick={handleBring}>
              {t('board.bring')}
            </PillButton>
          </Conditional.If>
        </BoardNotice>
      );
    }
    const handleEdit = () => handleOpen({ kind: 'boardForm', isNew: false });
    if (!board.columns.length) {
      return (
        <BoardNotice title={t('board.empty')}>
          <PillButton size="large" onClick={handleEdit} className="px-4.25">
            + {t('board.addColumn')}
          </PillButton>
        </BoardNotice>
      );
    }
    return (
      <BoardColumns
        key={board.id}
        board={board}
        onOpenTask={(taskId) => handleOpen({ kind: 'task', taskId })}
        onNewColumn={handleEdit}
        onChange={handleChange}
      />
    );
  };

  return (
    <div className="bg-canvas flex h-dvh overflow-hidden">
      <Conditional.If condition={!isSidebarHidden}>
        <Sidebar
          boards={boards}
          currentId={board?.id}
          onNew={() => handleOpen({ kind: 'boardForm', isNew: true })}
          onHide={() => handleSidebar(true)}
        />
      </Conditional.If>
      <div className="flex min-w-0 grow flex-col">
        <BoardHeader boards={boards} board={board} isSidebarHidden={isSidebarHidden} onOpen={handleOpen} />
        <main id="main" tabIndex={-1} className="board-scroll min-h-0 grow overflow-auto outline-none">
          {content()}
        </main>
      </div>
      <Conditional.If condition={isSidebarHidden}>
        <button
          type="button"
          aria-label={t('show')}
          onClick={() => handleSidebar(false)}
          className="bg-brand hover:bg-brand-light focus-ring max-tablet:hidden fixed start-0 bottom-8 z-30 flex h-12 w-14 cursor-pointer items-center justify-center rounded-e-full pe-1 text-white transition-colors"
        >
          <ShowIcon />
        </button>
      </Conditional.If>
      <Conditional.If condition={!!panel}>
        <Suspense>
          <BoardPanels board={board} panel={panel} isOpen={isOpen} onOpen={handleOpen} onClose={() => setIsOpen(false)} />
        </Suspense>
      </Conditional.If>
    </div>
  );
};
