import type { FC } from 'react';

import type { Board } from '@app-types';

import { KitLink } from '@contexts';
import { useAppTranslation } from '@hooks/shared';

import { BoardIcon } from '@assets/icons';
import { cn } from '@utils';
import { FULL_ROUTES_PATH } from '@routes';

type BoardListProps = { boards: Board[]; currentId?: string; onPick?: () => void; onNew: () => void };

const ROW =
  'type-m focus-ring flex h-12 w-full cursor-pointer items-center gap-3 rounded-e-full ps-6 pe-4 text-start transition-colors desktop:gap-4 desktop:ps-8';

/** Every board, and the way to a new one. */
export const BoardList: FC<BoardListProps> = ({ boards, currentId, onPick, onNew }) => {
  const { t } = useAppTranslation('boards');

  return (
    <nav aria-label={t('switch')}>
      <h2 className="type-s text-fg-muted desktop:ps-8 ps-6 uppercase">
        {t('boards')} ({boards.length})
      </h2>
      <ul className="mt-4.75 pe-6">
        {boards.map(({ id, name }) => (
          <li key={id}>
            <KitLink
              href={`${FULL_ROUTES_PATH.BOARDS.VIEW}/${id}`}
              aria-current={id === currentId ? 'page' : undefined}
              onClick={onPick}
              className={cn(ROW, id === currentId ? 'bg-brand text-white' : 'text-fg-muted hover:bg-row-hover hover:text-brand')}
            >
              <BoardIcon className="shrink-0" />
              <bdi className="truncate">{name}</bdi>
            </KitLink>
          </li>
        ))}
        <li>
          <button type="button" onClick={onNew} className={cn(ROW, 'text-brand hover:bg-row-hover')}>
            <BoardIcon className="shrink-0" />
            <span>+ {t('newBoard')}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
};
