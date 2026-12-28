import type { FC } from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';

import { Conditional } from '@components/utils';

import type { Board, BoardChange } from '@app-types';

import { useKitNavigate } from '@contexts';
import { useChangeBoardsMutation } from '@hooks/mutations';
import { useAppTranslation, useToast } from '@hooks/shared';

import { findTask } from '@utils';
import { FULL_ROUTES_PATH } from '@routes';

import { BoardForm } from './BoardForm';
import { DeletePanel } from './DeletePanel';
import { TaskForm } from './TaskForm';
import { TaskPanel } from './TaskPanel';
import type { Panel } from './types';

type BoardPanelsProps = { board?: Board; panel: Panel | null; isOpen: boolean; onOpen: (panel: Panel) => void; onClose: () => void };

/** The app's one dialog, showing whichever panel was asked for. */
export const BoardPanels: FC<BoardPanelsProps> = ({ board, panel, isOpen, onOpen, onClose }) => {
  const { t } = useAppTranslation('boards');
  const { toast } = useToast();
  const navigate = useKitNavigate();
  const boards = useChangeBoardsMutation();

  const send = (change: BoardChange, onDone?: () => void) =>
    boards.mutate(change, { onSuccess: onDone, onError: () => toast({ title: t('toast.failed'), tone: 'danger' }) });
  const handleSave = (change: BoardChange) =>
    send(change, () => {
      onClose();
      if (change.type === 'saveBoard') navigate(`${FULL_ROUTES_PATH.BOARDS.VIEW}/${change.board.id}`);
    });

  const taskId = panel && 'taskId' in panel && panel.taskId;
  const placed = !!board && !!taskId && findTask([board], taskId);
  const isForm = panel?.kind === 'taskForm' || panel?.kind === 'boardForm';
  /** A stray press beside a form must not lose what was typed. */
  const handleOutside = (event: Event) => {
    if (isForm) event.preventDefault();
  };

  /** Back to the task's card, which may be in another column by now. */
  const handleFocusBack = (event: Event) => {
    const card = placed && document.querySelector<HTMLElement>(`main [data-task="${placed.task.id}"]`);
    if (!card) return;
    event.preventDefault();
    card.focus();
  };

  const content = () => {
    if (panel?.kind === 'boardForm') {
      return <BoardForm board={panel.isNew ? undefined : board} isSaving={boards.isPending} onSave={handleSave} />;
    }
    if (!panel || !board) return null;
    if (panel.kind === 'taskForm') return <TaskForm board={board} taskId={panel.taskId} isSaving={boards.isPending} onSave={handleSave} />;
    if (panel.kind === 'deleteBoard') {
      const handleDelete = () => {
        onClose();
        send({ type: 'deleteBoard', boardId: board.id });
        navigate(FULL_ROUTES_PATH.HOME.INDEX);
      };
      return <DeletePanel what="board" name={board.name} isDeleting={boards.isPending} onConfirm={handleDelete} onCancel={onClose} />;
    }
    if (!placed) return null;
    const { task, column } = placed;
    if (panel.kind === 'deleteTask') {
      const handleDelete = () => {
        onClose();
        send({ type: 'deleteTask', taskId: task.id });
      };
      return <DeletePanel what="task" name={task.title} isDeleting={boards.isPending} onConfirm={handleDelete} onCancel={onClose} />;
    }
    return (
      <TaskPanel
        board={board}
        task={task}
        columnId={column.id}
        onChange={send}
        onEdit={() => onOpen({ kind: 'taskForm', taskId: task.id })}
        onDelete={() => onOpen({ kind: 'deleteTask', taskId: task.id })}
      />
    );
  };

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-50 grid place-items-center overflow-y-auto px-4 py-10">
          <DialogPrimitive.Content
            key={panel?.kind}
            aria-describedby={undefined}
            onInteractOutside={handleOutside}
            onCloseAutoFocus={handleFocusBack}
            className="bg-surface rounded-sheet tablet:p-8 w-full max-w-120 p-6 outline-none"
          >
            {content()}
            <Conditional.If condition={panel?.kind === 'task' || isForm}>
              <DialogPrimitive.Close className="type-body focus-ring bg-surface text-fg sr-only rounded-sm focus:not-sr-only focus:mt-4">
                {t('form.close')}
              </DialogPrimitive.Close>
            </Conditional.If>
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
