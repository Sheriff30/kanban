export const ISSUE_TYPES = ['story', 'task', 'bug', 'epic'] as const;
export const PRIORITIES = [5, 4, 3, 2, 1] as const;
export const ROLES = ['viewer', 'member', 'admin'] as const;
export const LINK_KINDS = ['blocks', 'relates', 'duplicates'] as const;
export const POINTS = [1, 2, 3, 5, 8, 13] as const;
export const VIEWS = ['board', 'backlog', 'timeline', 'list', 'calendar', 'reports', 'rules', 'settings'] as const;
export type View = (typeof VIEWS)[number];
/** A sprint is two weeks unless somebody says otherwise. */
export const SPRINT_DAYS = 13;
