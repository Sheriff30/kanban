/** The dots beside the columns' names, in turn: the design's three, then more in their spirit. */
export const COLUMN_DOTS = ['bg-dot-1', 'bg-dot-2', 'bg-dot-3', 'bg-dot-4', 'bg-dot-5', 'bg-dot-6'] as const;

/** What the database accepts, too. */
export const LONGEST = { name: 60, title: 200, description: 2000 } as const;
export const MOST = { columns: 12, subtasks: 30 } as const;

export const DEMO_STORAGE_KEY = 'kanban-demo';
export const SIDEBAR_STORAGE_KEY = 'kanban-sidebar';
