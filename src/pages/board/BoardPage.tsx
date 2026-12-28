import { Navigate, useParams } from 'react-router';

import { useBoardsQuery } from '@hooks/queries';

import { FULL_ROUTES_PATH } from '@routes';

import { BoardView } from '@views/board/BoardView';

export default function BoardPage() {
  const { boardId } = useParams();
  const { data: boards, isPending, refetch } = useBoardsQuery();
  const board = boardId ? boards?.find(({ id }) => id === boardId) : boards?.[0];

  // Deleted, or someone else's: the first board instead.
  if (boards && boardId && !board) return <Navigate to={FULL_ROUTES_PATH.HOME.INDEX} replace />;

  const state = boards ? 'ready' : isPending ? 'pending' : 'failed';
  return <BoardView boards={boards ?? []} board={board} state={state} onRetry={() => void refetch()} />;
}
