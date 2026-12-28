export type Subtask = { id: string; title: string; isDone: boolean };

export type Task = { id: string; title: string; description: string; subtasks: Subtask[] };

export type Column = { id: string; name: string; tasks: Task[] };

export type Board = { id: string; name: string; columns: Column[] };

/** A board as its form sends it: columns by name and order. Their tasks stay where they are; a column left out goes, tasks and all. */
export type BoardOutline = { id: string; name: string; columns: { id: string; name: string }[] };

/** Everything that can be done to the boards. */
export type BoardChange =
  | { type: 'saveBoard'; board: BoardOutline }
  | { type: 'deleteBoard'; boardId: string }
  /** A new task, or one that changes column, goes to the bottom of its column. */
  | { type: 'saveTask'; columnId: string; task: Task }
  | { type: 'moveTask'; taskId: string; columnId: string; index: number }
  | { type: 'deleteTask'; taskId: string };

/** Where boards live: the account's database, or a visitor's own browser. */
export type BoardStore = {
  getAll: () => Promise<Board[]>;
  change: (change: BoardChange) => Promise<void>;
};
