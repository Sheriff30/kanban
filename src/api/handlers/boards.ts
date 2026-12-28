import type { BoardChange, BoardStore } from '@app-types';

// Loaded once someone signs in: a visitor trying the app never downloads Supabase.
const database = async () => (await import('@api/config/SupabaseClient')).supabase;

const send = async (change: BoardChange) => {
  const db = await database();
  switch (change.type) {
    case 'saveBoard':
      return db.rpc('save_board', { board_id: change.board.id, name: change.board.name, columns: change.board.columns });
    case 'deleteBoard':
      return db.rpc('delete_board', { board_id: change.boardId });
    case 'saveTask': {
      const { id, title, description, subtasks } = change.task;
      return db.rpc('save_task', { task_id: id, column_id: change.columnId, title, description, subtasks });
    }
    case 'moveTask':
      return db.rpc('move_task', { task_id: change.taskId, column_id: change.columnId, place: change.index });
    case 'deleteTask':
      return db.rpc('delete_task', { task_id: change.taskId });
  }
};

/** The signed-in person's boards. The database shows nobody anyone else's. */
export const accountBoards: BoardStore = {
  async getAll() {
    const { data, error } = await (
      await database()
    )
      .from('boards')
      .select('id, name, columns(id, name, tasks(id, title, description, subtasks))')
      .order('position')
      .order('position', { referencedTable: 'columns' })
      .order('position', { referencedTable: 'columns.tasks' });
    if (error) throw error;
    return data;
  },

  async change(change) {
    const { error } = await send(change);
    if (error) throw error;
  },
};
