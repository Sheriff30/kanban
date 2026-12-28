'use client';

import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@hooks/shared';

import { accountBoards } from '@api/handlers/boards';
import { demoBoards } from '@api/handlers/demoBoards';

/** The account's boards once signed in, the demo's before that; each under its own key, so they never mix. */
export const useBoardStore = () => {
  const { currentUser } = useAuth();
  return { store: currentUser ? accountBoards : demoBoards, queryKey: ['boards', currentUser?.userId ?? 'demo'] };
};

export const useBoardsQuery = () => {
  const { store, queryKey } = useBoardStore();
  return useQuery({ queryKey, queryFn: store.getAll });
};
