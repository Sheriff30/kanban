'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { Board, BoardChange } from '@app-types';

import { applyChange, copyBoards } from '@utils';

import { useBoardStore } from '../queries/boards';

/** One change to the boards. It shows at once, and is taken back if it can't be saved. */
export function useChangeBoardsMutation() {
  const queryClient = useQueryClient();
  const { store, queryKey } = useBoardStore();

  return useMutation({
    // One after another, in the order they were made.
    scope: { id: 'boards' },
    mutationFn: store.change,
    onMutate: (change: BoardChange) => {
      void queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData<Board[]>(queryKey);
      queryClient.setQueryData<Board[]>(queryKey, (boards) => boards && applyChange(boards, change));
      return { before };
    },
    onError: (_error, _change, context) => {
      if (context) queryClient.setQueryData(queryKey, context.before);
      return queryClient.invalidateQueries({ queryKey });
    },
  });
}

/** Copies boards into the ones on screen: the demo's, into a new account. */
export function useCopyBoardsMutation() {
  const queryClient = useQueryClient();
  const { store, queryKey } = useBoardStore();

  return useMutation({
    mutationFn: async (boards: Board[]) => {
      for (const change of copyBoards(boards)) await store.change(change);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
