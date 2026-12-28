import type { Subtask } from './Board';

/** The part of the shared Supabase project that belongs to this app: the `kanban` schema. Everything is written through its functions. */
type Relation<TName extends string, TColumn extends string, TTo extends string> = {
  foreignKeyName: TName;
  columns: [TColumn];
  isOneToOne: false;
  referencedRelation: TTo;
  referencedColumns: ['id'];
};

type ReadOnly<TRow, TRelations extends unknown[] = []> = { Row: TRow; Insert: never; Update: never; Relationships: TRelations };

type Tables = {
  boards: ReadOnly<{ id: string; name: string; position: number }>;
  columns: ReadOnly<
    { id: string; board_id: string; name: string; position: number },
    [Relation<'columns_board_id_fkey', 'board_id', 'boards'>]
  >;
  tasks: ReadOnly<
    { id: string; column_id: string; title: string; description: string; subtasks: Subtask[]; position: number },
    [Relation<'tasks_column_id_fkey', 'column_id', 'columns'>]
  >;
};

type Functions = {
  save_board: { Args: { board_id: string; name: string; columns: { id: string; name: string }[] }; Returns: undefined };
  delete_board: { Args: { board_id: string }; Returns: undefined };
  save_task: {
    Args: { task_id: string; column_id: string; title: string; description: string; subtasks: Subtask[] };
    Returns: undefined;
  };
  move_task: { Args: { task_id: string; column_id: string; place: number }; Returns: undefined };
  delete_task: { Args: { task_id: string }; Returns: undefined };
};

export type Database = {
  kanban: {
    Tables: Tables;
    Views: Record<never, never>;
    Functions: Functions;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
