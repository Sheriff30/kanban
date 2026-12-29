export type IssueType = 'epic' | 'story' | 'task' | 'bug';
export type Category = 'todo' | 'doing' | 'done';
export type Role = 'viewer' | 'member' | 'admin' | 'owner';
export type LinkKind = 'blocks' | 'relates' | 'duplicates';

export type Person = { id: string; name: string; color: number; role: Role; userId: string | null; isGone: boolean };
export type Status = { id: string; name: string; category: Category; wip: number | null; position: number };
export type Sprint = {
  id: string;
  name: string;
  goal: string;
  state: 'planned' | 'active' | 'done';
  startsOn: string | null;
  endsOn: string | null;
  committed: number | null;
  completed: number | null;
};
export type Step = { id: string; text: string; done: boolean };
export type Issue = {
  id: string;
  number: number;
  type: IssueType;
  title: string;
  description: string;
  statusId: string;
  /** 1, whenever, to 5, now. */
  priority: number;
  assigneeId: string | null;
  reporterId: string | null;
  epicId: string | null;
  sprintId: string | null;
  points: number | null;
  startsOn: string | null;
  dueOn: string | null;
  labels: string[];
  checklist: Step[];
  rank: number;
  createdAt: string;
  updatedAt: string;
  doneAt: string | null;
};
/** What can be changed about an issue, one field or several. */
export type IssueChanges = Partial<Omit<Issue, 'id' | 'number' | 'reporterId' | 'rank' | 'createdAt' | 'updatedAt' | 'doneAt'>>;
export type IssueLink = { id: string; fromId: string; toId: string; kind: LinkKind };
export type RuleCause = { on: 'created' | 'status' | 'priority' | 'comment'; to?: string | number; type?: IssueType };
export type RuleEffect = { changes?: Record<string, unknown>; comment?: string; finish?: boolean };
export type Rule = { id: string; name: string; isOn: boolean; cause: RuleCause; effect: RuleEffect; runs: number; ranAt: string | null };
export type SavedFilter = { id: string; name: string; query: string };
export type Project = {
  id: string;
  key: string;
  name: string;
  about: string;
  isSample: boolean;
  me: Person;
  people: Person[];
  statuses: Status[];
  sprints: Sprint[];
  issues: Issue[];
  links: IssueLink[];
  rules: Rule[];
  filters: SavedFilter[];
};
export type IssueEvent = {
  id: number;
  issueId: string;
  memberId: string | null;
  field: string;
  before: unknown;
  after: unknown;
  rule: string | null;
  at: string;
};
export type IssueComment = {
  id: string;
  memberId: string | null;
  body: string;
  rule: string | null;
  createdAt: string;
  editedAt: string | null;
};
export type Notice = {
  id: number;
  projectId: string;
  projectKey: string;
  number: number;
  title: string;
  from: { name: string; color: number } | null;
  kind: 'assigned' | 'mentioned' | 'commented' | 'status';
  text: string;
  isRead: boolean;
  at: string;
};
export type HomeProject = {
  id: string;
  key: string;
  name: string;
  role: Role;
  open: number;
  done: number;
  people: { name: string; color: number }[];
};
export type HomeIssue = {
  id: string;
  key: string;
  number: number;
  type: IssueType;
  title: string;
  priority: number;
  due: string | null;
  status: string;
  category: Category;
};
export type Home = { projects: HomeProject[]; work: HomeIssue[] };
