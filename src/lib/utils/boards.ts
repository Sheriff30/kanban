import type { Board, BoardChange, Column, Task } from '@app-types';

export type Placed = { task: Task; column: Column; index: number };

export const findTask = (boards: Board[], taskId: string): Placed | null => {
  for (const { columns } of boards) {
    for (const column of columns) {
      const index = column.tasks.findIndex(({ id }) => id === taskId);
      const task = column.tasks[index];
      if (task) return { task, column, index };
    }
  }
  return null;
};

export const countDone = ({ subtasks }: Task) => subtasks.filter(({ isDone }) => isDone).length;

const changeColumns = (boards: Board[], change: (column: Column) => Column) =>
  boards.map((board) => ({ ...board, columns: board.columns.map(change) }));

const placeTask = (boards: Board[], task: Task, columnId: string, index?: number) =>
  changeColumns(boards, (column) => {
    const others = column.tasks.filter(({ id }) => id !== task.id);
    if (column.id === columnId) return { ...column, tasks: others.toSpliced(index ?? others.length, 0, task) };
    return others.length === column.tasks.length ? column : { ...column, tasks: others };
  });

/** What a change does to the boards. The demo keeps the answer; an account shows it while the database does the same. */
export const applyChange = (boards: Board[], change: BoardChange): Board[] => {
  switch (change.type) {
    case 'saveBoard': {
      const { id, name, columns } = change.board;
      const before = boards.find((board) => board.id === id);
      const tasksOf = (columnId: string) => before?.columns.find((column) => column.id === columnId)?.tasks ?? [];
      const saved: Board = { id, name, columns: columns.map((column) => ({ ...column, tasks: tasksOf(column.id) })) };
      return before ? boards.map((board) => (board.id === id ? saved : board)) : [...boards, saved];
    }
    case 'deleteBoard':
      return boards.filter(({ id }) => id !== change.boardId);
    case 'saveTask': {
      const placed = findTask(boards, change.task.id);
      return placeTask(boards, change.task, change.columnId, placed?.column.id === change.columnId ? placed.index : undefined);
    }
    case 'moveTask': {
      const placed = findTask(boards, change.taskId);
      return placed ? placeTask(boards, placed.task, change.columnId, change.index) : boards;
    }
    case 'deleteTask':
      return changeColumns(boards, (column) => ({ ...column, tasks: column.tasks.filter(({ id }) => id !== change.taskId) }));
  }
};

/** The changes that build these boards somewhere else, under ids of their own. */
export const copyBoards = (boards: Board[]): BoardChange[] =>
  boards.flatMap(({ name, columns }): BoardChange[] => {
    const copies = columns.map((column) => ({ ...column, id: crypto.randomUUID() }));
    return [
      {
        type: 'saveBoard',
        board: { id: crypto.randomUUID(), name, columns: copies.map(({ id, name: column }) => ({ id, name: column })) },
      },
      ...copies.flatMap(({ id: columnId, tasks }) =>
        tasks.map((task): BoardChange => ({
          type: 'saveTask',
          columnId,
          task: { ...task, id: crypto.randomUUID(), subtasks: task.subtasks.map((subtask) => ({ ...subtask, id: crypto.randomUUID() })) },
        })),
      ),
    ];
  });
