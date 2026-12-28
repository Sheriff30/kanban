import type { BoardChange } from '@app-types';

/** Sends a change from a form, which stays open until it is saved. */
export type SaveChange = (change: BoardChange) => void;

/** What the board's one dialog is showing. */
export type Panel =
  | { kind: 'task'; taskId: string }
  | { kind: 'taskForm'; taskId?: string }
  | { kind: 'boardForm'; isNew: boolean }
  | { kind: 'deleteTask'; taskId: string }
  | { kind: 'deleteBoard' };
