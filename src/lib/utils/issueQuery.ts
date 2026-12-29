import type { Issue, Project } from '@app-types';

/**
 * The language issues are searched with: `assignee = me and priority >= 4 order by due`. A query is read into a tree, and
 * the tree is asked about each issue. What is wrong with one is said with the place it goes wrong at.
 */
export const QUERY_FIELDS = [
  'type',
  'status',
  'priority',
  'assignee',
  'reporter',
  'epic',
  'sprint',
  'label',
  'points',
  'due',
  'created',
  'updated',
  'done',
  'text',
  'key',
] as const;
export type QueryField = (typeof QUERY_FIELDS)[number];
const OPERATORS = ['=', '!=', '~', '>=', '<=', '>', '<'] as const;
type Operator = (typeof OPERATORS)[number];
type Node =
  | { kind: 'and' | 'or'; parts: Node[] }
  | { kind: 'not'; part: Node }
  | { kind: 'is'; field: QueryField; operator: Operator; value: string }
  | { kind: 'in'; field: QueryField; values: string[] }
  | { kind: 'empty'; field: QueryField }
  | { kind: 'words'; value: string };
type Order = { field: QueryField; isDown: boolean };
type Query = { where: Node | null; order: Order[] };
export type QueryProblem = { problem: 'field' | 'operator' | 'value' | 'bracket' | 'extra' | 'quote'; at: number; word: string };

const DATES: QueryField[] = ['due', 'created', 'updated', 'done'];
const NUMBERS: QueryField[] = ['priority', 'points', 'key'];
export const PRIORITY_NAMES = ['', 'lowest', 'low', 'medium', 'high', 'urgent'];

type Token = { text: string; at: number; isQuoted: boolean };
class Problem extends Error {
  constructor(readonly detail: QueryProblem) {
    super(detail.problem);
  }
}
const tokensOf = (text: string): Token[] => {
  const tokens: Token[] = [];
  const pattern = /\s*(?:"([^"]*)"|(")|(!=|>=|<=|[=~<>(),])|([^\s"=~<>(),!]+)|(!))/gy;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const [whole, quoted, open, sign, word, bang] = match;
    const at = match.index + whole.length - whole.trimStart().length;
    if (open !== undefined) throw new Problem({ problem: 'quote', at, word: text.slice(at) });
    if (bang !== undefined) throw new Problem({ problem: 'operator', at, word: '!' });
    tokens.push({ text: quoted ?? sign ?? word ?? '', at, isQuoted: quoted !== undefined });
  }
  return tokens;
};

const read = (text: string): Query => {
  const tokens = tokensOf(text);
  let place = 0;
  const peek = (offset = 0) => tokens[place + offset];
  const isWord = (word: string, offset = 0) => {
    const token = peek(offset);
    return !!token && !token.isQuoted && token.text.toLowerCase() === word;
  };
  const fail = (problem: QueryProblem['problem']): never => {
    const token = peek();
    throw new Problem({ problem, at: token?.at ?? text.length, word: token?.text ?? '' });
  };
  const fieldAt = (): QueryField => {
    const token = peek();
    const field = token && !token.isQuoted ? QUERY_FIELDS.find((each) => each === token.text.toLowerCase()) : undefined;
    if (!field) return fail('field');
    place++;
    return field;
  };
  const valueAt = () => {
    const token = peek();
    if (!token || (!token.isQuoted && /^(?:[=~<>(),]|!=|>=|<=|and|or)$/i.test(token.text))) return fail('value');
    place++;
    return token.text;
  };
  const clause = (): Node => {
    const token = peek();
    if (!token) return fail('value');
    if (isWord('(')) {
      place++;
      const inner = either();
      if (!isWord(')')) return fail('bracket');
      place++;
      return inner;
    }
    if (isWord('not')) {
      place++;
      return { kind: 'not', part: clause() };
    }
    const next = peek(1);
    const hasOperator = !!next && !next.isQuoted && (OPERATORS.some((each) => each === next.text) || /^(?:in|is|not)$/i.test(next.text));
    // A word by itself is looked for in the text.
    if (token.isQuoted || !hasOperator) {
      if (!token.isQuoted && /^[=~<>(),]|^!=/.test(token.text)) return fail('field');
      place++;
      return { kind: 'words', value: token.text };
    }
    const field = fieldAt();
    if (isWord('is')) {
      place++;
      const isNot = isWord('not');
      if (isNot) place++;
      if (!isWord('empty')) return fail('value');
      place++;
      const node: Node = { kind: 'empty', field };
      return isNot ? { kind: 'not', part: node } : node;
    }
    const isNot = isWord('not');
    if (isNot) place++;
    if (isWord('in')) {
      place++;
      if (!isWord('(')) return fail('bracket');
      place++;
      const values = [valueAt()];
      while (isWord(',')) {
        place++;
        values.push(valueAt());
      }
      if (!isWord(')')) return fail('bracket');
      place++;
      const node: Node = { kind: 'in', field, values };
      return isNot ? { kind: 'not', part: node } : node;
    }
    if (isNot) return fail('operator');
    const operator = OPERATORS.find((each) => each === peek()?.text);
    if (!operator) return fail('operator');
    place++;
    return { kind: 'is', field, operator, value: valueAt() };
  };
  const both = (): Node => {
    const parts = [clause()];
    while (peek() && !isWord('or') && !isWord(')') && !isWord('order')) {
      if (isWord('and')) place++;
      parts.push(clause());
    }
    return parts.length === 1 && parts[0] ? parts[0] : { kind: 'and', parts };
  };
  const either = (): Node => {
    const parts = [both()];
    while (isWord('or')) {
      place++;
      parts.push(both());
    }
    return parts.length === 1 && parts[0] ? parts[0] : { kind: 'or', parts };
  };
  const where = !peek() || (isWord('order') && isWord('by', 1)) ? null : either();
  const order: Order[] = [];
  if (isWord('order') && isWord('by', 1)) {
    place += 2;
    do {
      if (isWord(',')) place++;
      const field = fieldAt();
      const isDown = isWord('desc');
      if (isDown || isWord('asc')) place++;
      order.push({ field, isDown });
    } while (isWord(','));
  }
  if (peek()) fail(isWord(')') ? 'bracket' : 'extra');
  return { where, order };
};

// ---------------------------------------------------------------- asking it about an issue

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replaceAll(/[\u0300-\u036F\u064B-\u0652]/g, '');
const dayOf = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
/** "today", "7d", "-2w" or a date, as a day. */
const dayFrom = (value: string, now: Date) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const match = /^(?:today)?([+-]?\d+)?([dw])?$/i.exec(value);
  if (!match || (!match[1] && value.toLowerCase() !== 'today')) return null;
  return dayOf(new Date(now.getTime() + Number(match[1] ?? 0) * (match[2]?.toLowerCase() === 'w' ? 7 : 1) * 86_400_000));
};
const numberFrom = (field: QueryField, value: string) => {
  if (field === 'priority') {
    const place = PRIORITY_NAMES.indexOf(value.toLowerCase());
    if (place > 0) return place;
  }
  const number = Number(field === 'key' ? value.replace(/^.*-/, '') : value);
  return Number.isFinite(number) ? number : null;
};

const compare = (a: number | string, operator: Operator, b: number | string) => {
  switch (operator) {
    case '=':
      return a === b;
    case '!=':
      return a !== b;
    case '>':
      return a > b;
    case '>=':
      return a >= b;
    case '<':
      return a < b;
    case '<=':
      return a <= b;
    case '~':
      return String(a).includes(String(b));
  }
};

/** Everything a query may ask of an issue, looked up once for the project. */
const factsOf = ({ key, people, statuses, sprints, issues }: Project) => {
  const names = <T extends { id: string }>(all: T[], name: (each: T) => string) => new Map(all.map((each) => [each.id, plain(name(each))]));
  const person = names(people, ({ name }) => name);
  const step = new Map(statuses.map((status) => [status.id, [plain(status.name), status.category]]));
  const sprint = new Map(sprints.map((each) => [each.id, [plain(each.name), each.state]]));
  const epic = new Map(
    issues
      .filter(({ type }) => type === 'epic')
      .map((each) => [each.id, [plain(each.title), `${key}-${each.number}`.toLowerCase(), String(each.number)]]),
  );
  const one = (value: string | undefined) => (value === undefined ? [] : [value]);
  return (issue: Issue, field: QueryField): string[] => {
    switch (field) {
      case 'type':
        return [issue.type];
      case 'status':
        return step.get(issue.statusId) ?? [];
      case 'assignee':
        return one(person.get(issue.assigneeId ?? ''));
      case 'reporter':
        return one(person.get(issue.reporterId ?? ''));
      case 'epic':
        return epic.get(issue.epicId ?? '') ?? [];
      case 'sprint':
        return sprint.get(issue.sprintId ?? '') ?? [];
      case 'label':
        return issue.labels.map(plain);
      case 'text':
        return [plain(`${issue.title} ${issue.description} ${key}-${issue.number}`)];
      case 'priority':
        return [String(issue.priority)];
      case 'points':
        return issue.points === null ? [] : [String(issue.points)];
      case 'key':
        return [String(issue.number)];
      case 'due':
        return issue.dueOn ? [issue.dueOn] : [];
      case 'created':
        return [dayOf(new Date(issue.createdAt))];
      case 'updated':
        return [dayOf(new Date(issue.updatedAt))];
      case 'done':
        return issue.doneAt ? [dayOf(new Date(issue.doneAt))] : [];
    }
  };
};

/** Checks the values too, so that `due < soon` is told apart from nothing being due. */
const checked = (node: Node, text: string, now: Date): void => {
  if (node.kind === 'and' || node.kind === 'or') return node.parts.forEach((part) => checked(part, text, now));
  if (node.kind === 'not') return checked(node.part, text, now);
  if (node.kind !== 'is' && node.kind !== 'in') return;
  for (const value of node.kind === 'is' ? [node.value] : node.values) {
    const isWrong =
      value.toLowerCase() !== 'empty' &&
      ((DATES.includes(node.field) && !dayFrom(value, now)) || (NUMBERS.includes(node.field) && numberFrom(node.field, value) === null));
    if (isWrong) throw new Problem({ problem: 'value', at: Math.max(0, text.lastIndexOf(value)), word: value });
  }
};

export type IssueQuery = { find: (issues: Issue[]) => Issue[]; hasOrder: boolean };
export const readQuery = (text: string, project: Project, now = new Date()): IssueQuery | QueryProblem => {
  let query: Query;
  try {
    query = read(text);
    if (query.where) checked(query.where, text, now);
  } catch (error) {
    if (error instanceof Problem) return error.detail;
    throw error;
  }
  const facts = factsOf(project);
  const me = plain(project.me.name);
  const holds = (issue: Issue, field: QueryField, operator: Operator, typed: string): boolean => {
    const own = facts(issue, field);
    if (typed.toLowerCase() === 'empty') return operator === '!=' ? own.length > 0 : own.length === 0;
    const isPerson = field === 'assignee' || field === 'reporter';
    if (isPerson && typed.toLowerCase() === 'me') {
      const isMine = (field === 'assignee' ? issue.assigneeId : issue.reporterId) === project.me.id;
      return operator === '!=' ? !isMine : isMine;
    }
    if (operator === '!=') return !holds(issue, field, '=', typed);
    if (DATES.includes(field)) {
      const day = dayFrom(typed, now);
      return !!day && own.some((value) => compare(value, operator, day));
    }
    if (NUMBERS.includes(field)) {
      const number = numberFrom(field, typed);
      return number !== null && own.some((value) => compare(Number(value), operator, number));
    }
    const value = plain(typed);
    // A name is known by its first part too: "omar" is Omar Adel.
    return own.some((each) =>
      operator === '~' || field === 'text'
        ? each.includes(value)
        : each === value || ((isPerson || field === 'epic') && each.startsWith(`${value} `)),
    );
  };
  const asks = (issue: Issue, node: Node): boolean => {
    switch (node.kind) {
      case 'and':
        return node.parts.every((part) => asks(issue, part));
      case 'or':
        return node.parts.some((part) => asks(issue, part));
      case 'not':
        return !asks(issue, node.part);
      case 'is':
        return holds(issue, node.field, node.operator, node.value);
      case 'in':
        return node.values.some((value) => holds(issue, node.field, '=', value));
      case 'empty':
        return facts(issue, node.field).length === 0;
      case 'words':
        return holds(issue, 'text', '~', node.value) || holds(issue, 'assignee', '~', node.value === me ? 'me' : node.value);
    }
  };
  const place = new Map(project.statuses.map(({ id }, index) => [id, index]));
  const valueOf = (issue: Issue, field: QueryField): string | number | null => {
    if (field === 'status') return place.get(issue.statusId) ?? 0;
    const [value = null] = facts(issue, field);
    return value !== null && NUMBERS.includes(field) ? Number(value) : value;
  };
  return {
    hasOrder: query.order.length > 0,
    find: (issues) => {
      const { where, order } = query;
      const kept = where ? issues.filter((issue) => asks(issue, where)) : issues;
      if (!order.length) return kept;
      return kept.toSorted((a, b) => {
        for (const { field, isDown } of order) {
          const [one, two] = [valueOf(a, field), valueOf(b, field)];
          if (one === two) continue;
          // Nothing goes last, whichever way it is ordered.
          if (one === null) return 1;
          if (two === null) return -1;
          const way = typeof one === 'number' && typeof two === 'number' ? one - two : String(one).localeCompare(String(two));
          return isDown ? -way : way;
        }
        return a.rank - b.rank;
      });
    },
  };
};
export const isProblem = (query: IssueQuery | QueryProblem): query is QueryProblem => 'problem' in query;

// ---------------------------------------------------------------- finishing it for them

export type Suggestion = { text: string; from: number };
const quoted = (text: string) => (/[\s"=~<>(),!]/.test(text) ? `"${text.replaceAll('"', '')}"` : text);
/** What could come next at the end of what is typed, and where it goes. */
export const suggestQuery = (text: string, { people, statuses, sprints, issues }: Project): Suggestion[] => {
  const match = /(?:"[^"]*|[^\s"=~<>(),!]*)$/.exec(text);
  const from = match?.index ?? text.length;
  const word = plain((match?.[0] ?? '').replace('"', ''));
  const before = text.slice(0, from).trimEnd().toLowerCase();
  const offer = (all: string[]) =>
    [...new Set(all)]
      .filter((each) => plain(each).startsWith(word) && plain(each) !== word)
      .slice(0, 8)
      .map((each) => ({ text: quoted(each), from }));
  if (/\border by(?: [^()]*,)?$/.test(before)) return offer([...QUERY_FIELDS]);
  const field = /(\w+)\s*(?:!=|>=|<=|[=~<>]|(?:not )?in\s*\((?:[^()]*,)?)$/.exec(before)?.[1];
  if (field) {
    const live = people.filter(({ isGone }) => !isGone).map(({ name }) => name);
    const values: Record<string, string[]> = {
      type: ['story', 'task', 'bug', 'epic'],
      status: ['done', ...statuses.map(({ name }) => name)],
      priority: PRIORITY_NAMES.slice(1).toReversed(),
      assignee: ['me', 'empty', ...live],
      reporter: ['me', ...live],
      sprint: ['active', 'empty', ...sprints.map(({ name }) => name).toReversed()],
      epic: ['empty', ...issues.filter(({ type }) => type === 'epic').map(({ title }) => title)],
      label: [...new Set(issues.flatMap(({ labels }) => labels))].toSorted(),
      due: ['today', '7d', '-1d', 'empty'],
      created: ['-7d', '-30d', 'today'],
      updated: ['-1d', '-7d', 'today'],
      done: ['-7d', '-14d', 'today'],
      points: ['empty', '1', '3', '5', '8'],
    };
    return offer(values[field] ?? []);
  }
  if (!before || /(?:\(|\band|\bor|\bnot)$/.test(before)) return offer([...QUERY_FIELDS]);
  if (new RegExp(`(?:^|[\\s(])(?:${QUERY_FIELDS.join('|')})$`).test(before))
    return word ? offer(['in', 'is']) : ['=', '!=', '>=', '<=', '~', 'in (', 'is empty'].map((each) => ({ text: each, from }));
  return ['and', 'or', 'order by'].filter((each) => each.startsWith(word) && each !== word).map((each) => ({ text: each, from }));
};
