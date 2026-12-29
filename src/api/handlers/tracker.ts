import type {
  Home,
  Issue,
  IssueChanges,
  IssueComment,
  IssueEvent,
  LinkKind,
  Notice,
  Person,
  Project,
  Role,
  RuleCause,
  RuleEffect,
  Status,
  Step,
} from '@app-types';

import { slugOf, toColumns } from '@utils';

import { asSomebody, database } from './session';

type Failure = { message: string } | null;
const fail = (error: Failure) => {
  if (error) throw new Error(error.message);
};
const PAGE = 1000;
/** Every row, however many there are: the database gives a thousand at a time. */
const everything = async <T>(ask: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: Failure }>, most = 20_000) => {
  const rows: T[] = [];
  while (rows.length < most) {
    const { data, error } = await ask(rows.length, rows.length + PAGE - 1);
    fail(error);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) break;
  }
  return rows;
};
const ISSUE =
  'id, number, type, title, description, status_id, priority, assignee_id, reporter_id, epic_id, sprint_id, points, starts_on, due_on, labels, checklist, rank, created_at, updated_at, done_at';

export const trackerApi = {
  async home(language: string): Promise<Home> {
    const client = await asSomebody();
    fail((await client.rpc('start', { p_lang: language })).error);
    const { data, error } = await client.rpc('home');
    fail(error);
    return data as unknown as Home;
  },

  async project(slug: string): Promise<Project | null> {
    const client = await asSomebody();
    const { data: found, error } = await client.from('projects').select('id, key, name, about, is_sample');
    fail(error);
    const project = found?.find((each) => slugOf(each) === slug);
    if (!project) return null;
    const { id } = project;
    const [{ data: session }, people, statuses, sprints, issues, links, rules, filters] = await Promise.all([
      client.auth.getSession(),
      client.from('members').select('id, name, color, role, user_id, is_gone').eq('project_id', id).order('created_at').order('id'),
      client.from('statuses').select('id, name, category, wip, position').eq('project_id', id).order('position').order('id'),
      client
        .from('sprints')
        .select('id, name, goal, state, starts_on, ends_on, committed, completed')
        .eq('project_id', id)
        .order('created_at')
        .order('id'),
      everything((from, to) => client.from('issues').select(ISSUE).eq('project_id', id).order('rank').order('number').range(from, to)),
      everything((from, to) => client.from('links').select('id, from_id, to_id, kind').eq('project_id', id).order('id').range(from, to)),
      client.from('rules').select('id, name, is_on, cause, effect, runs, ran_at').eq('project_id', id).order('created_at').order('id'),
      client.from('filters').select('id, name, query').eq('project_id', id).order('created_at').order('id'),
    ]);
    for (const each of [people, statuses, sprints, rules, filters]) fail(each.error);
    const team = (people.data ?? []).map(({ user_id, is_gone, role, ...person }): Person => ({
      ...person,
      role: role as Role,
      userId: user_id,
      isGone: is_gone,
    }));
    const me = team.find(({ userId }) => userId === session.session?.user.id);
    if (!me) return null;
    return {
      id,
      key: project.key,
      name: project.name,
      about: project.about,
      isSample: project.is_sample,
      me,
      people: team,
      statuses: (statuses.data ?? []).map((status) => ({ ...status, category: status.category as Status['category'] })),
      sprints: (sprints.data ?? []).map(({ starts_on, ends_on, state, ...sprint }) => ({
        ...sprint,
        state: state as 'planned' | 'active' | 'done',
        startsOn: starts_on,
        endsOn: ends_on,
      })),
      issues: issues.map((row): Issue => ({
        id: row.id,
        number: row.number,
        type: row.type as Issue['type'],
        title: row.title,
        description: row.description,
        statusId: row.status_id,
        priority: row.priority,
        assigneeId: row.assignee_id,
        reporterId: row.reporter_id,
        epicId: row.epic_id,
        sprintId: row.sprint_id,
        points: row.points,
        startsOn: row.starts_on,
        dueOn: row.due_on,
        labels: row.labels,
        checklist: row.checklist as unknown as Step[],
        rank: row.rank,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        doneAt: row.done_at,
      })),
      links: links.map(({ from_id, to_id, kind, ...link }) => ({ ...link, fromId: from_id, toId: to_id, kind: kind as LinkKind })),
      rules: (rules.data ?? []).map(({ is_on, ran_at, cause, effect, ...rule }) => ({
        ...rule,
        isOn: is_on,
        ranAt: ran_at,
        cause: cause as RuleCause,
        effect: effect as RuleEffect,
      })),
      filters: filters.data ?? [],
    };
  },

  async events(where: { projectId: string } | { issueId: string }): Promise<IssueEvent[]> {
    const client = await asSomebody();
    const ask = client.from('events').select('id, issue_id, member_id, field, before, after, rule, at');
    const rows = await everything((from, to) =>
      ('issueId' in where
        ? ask.eq('issue_id', where.issueId)
        : ask.eq('project_id', where.projectId).in('field', ['status_id', 'sprint_id'])
      )
        .order('id')
        .range(from, to),
    );
    return rows.map(({ issue_id, member_id, ...event }) => ({ ...event, issueId: issue_id, memberId: member_id }));
  },
  async comments(issueId: string): Promise<IssueComment[]> {
    const { data, error } = await (
      await asSomebody()
    )
      .from('comments')
      .select('id, member_id, body, rule, created_at, edited_at')
      .eq('issue_id', issueId)
      .order('created_at')
      .limit(500);
    fail(error);
    return (data ?? []).map(({ member_id, created_at, edited_at, ...comment }) => ({
      ...comment,
      memberId: member_id,
      createdAt: created_at,
      editedAt: edited_at,
    }));
  },
  async watchers(issueId: string): Promise<string[]> {
    const { data, error } = await (await asSomebody()).from('watchers').select('member_id').eq('issue_id', issueId);
    fail(error);
    return (data ?? []).map(({ member_id }) => member_id);
  },

  // ---------------------------------------------------------------- issues

  async create(projectId: string, { title, ...changes }: IssueChanges & { title: string }): Promise<number> {
    const { data, error } = await (
      await asSomebody()
    ).rpc('create_issue', { p_project: projectId, p_fields: { title, ...toColumns(changes) } as never });
    fail(error);
    return data ?? 0;
  },
  async change(ids: string[], changes: IssueChanges): Promise<void> {
    fail((await (await asSomebody()).rpc('change_issues', { p_ids: ids, p_changes: toColumns(changes) as never })).error);
  },
  async move({ id, after, before, changes }: { id: string; after?: string; before?: string; changes: IssueChanges }): Promise<void> {
    // Null says there is nobody on that side.
    fail(
      (
        await (
          await asSomebody()
        ).rpc('move_issue', {
          p_id: id,
          p_after: (after ?? null) as never,
          p_before: (before ?? null) as never,
          p_changes: toColumns(changes) as never,
        })
      ).error,
    );
  },
  async remove(ids: string[]): Promise<void> {
    fail((await (await asSomebody()).rpc('delete_issues', { p_ids: ids })).error);
  },
  async link(projectId: string, fromId: string, toId: string, kind: LinkKind): Promise<void> {
    fail((await (await asSomebody()).from('links').insert({ project_id: projectId, from_id: fromId, to_id: toId, kind })).error);
  },
  async unlink(id: string): Promise<void> {
    fail((await (await asSomebody()).from('links').delete().eq('id', id)).error);
  },
  async comment(issueId: string, body: string): Promise<void> {
    fail((await (await asSomebody()).rpc('add_comment', { p_issue: issueId, p_body: body })).error);
  },
  async editComment(id: string, body: string): Promise<void> {
    fail((await (await asSomebody()).from('comments').update({ body, edited_at: new Date().toISOString() }).eq('id', id)).error);
  },
  async removeComment(id: string): Promise<void> {
    fail((await (await asSomebody()).from('comments').delete().eq('id', id)).error);
  },
  async watch(projectId: string, issueId: string, memberId: string, isOn: boolean): Promise<void> {
    const watchers = (await asSomebody()).from('watchers');
    fail(
      (
        await (isOn
          ? watchers.insert({ project_id: projectId, issue_id: issueId, member_id: memberId })
          : watchers.delete().eq('issue_id', issueId).eq('member_id', memberId))
      ).error,
    );
  },

  // ---------------------------------------------------------------- sprints and steps

  async addSprint(projectId: string, name: string): Promise<void> {
    fail((await (await asSomebody()).from('sprints').insert({ project_id: projectId, name })).error);
  },
  async changeSprint(id: string, { name, goal }: { name: string; goal: string }): Promise<void> {
    fail((await (await asSomebody()).from('sprints').update({ name, goal }).eq('id', id)).error);
  },
  async removeSprint(id: string): Promise<void> {
    fail((await (await asSomebody()).from('sprints').delete().eq('id', id)).error);
  },
  async startSprint(id: string, endsOn: string): Promise<void> {
    fail((await (await asSomebody()).rpc('start_sprint', { p_id: id, p_ends: endsOn })).error);
  },
  async endSprint(id: string, to: string | null): Promise<void> {
    fail((await (await asSomebody()).rpc('end_sprint', { p_id: id, p_to: to as never })).error);
  },
  async addStatus(projectId: string, status: Pick<Status, 'name' | 'category' | 'position'>): Promise<void> {
    fail((await (await asSomebody()).from('statuses').insert({ project_id: projectId, ...status })).error);
  },
  async changeStatus(id: string, status: Partial<Omit<Status, 'id'>>): Promise<void> {
    fail((await (await asSomebody()).from('statuses').update(status).eq('id', id)).error);
  },
  async removeStatus(id: string, to: string): Promise<void> {
    fail((await (await asSomebody()).rpc('remove_status', { p_id: id, p_to: to })).error);
  },

  // ---------------------------------------------------------------- rules and filters

  async addRule(projectId: string, rule: { name: string; cause: RuleCause; effect: RuleEffect }): Promise<void> {
    fail(
      (
        await (
          await asSomebody()
        )
          .from('rules')
          .insert({ project_id: projectId, name: rule.name, cause: rule.cause as never, effect: rule.effect as never })
      ).error,
    );
  },
  async switchRule(id: string, isOn: boolean): Promise<void> {
    fail((await (await asSomebody()).from('rules').update({ is_on: isOn }).eq('id', id)).error);
  },
  async removeRule(id: string): Promise<void> {
    fail((await (await asSomebody()).from('rules').delete().eq('id', id)).error);
  },
  async keepFilter(projectId: string, name: string, query: string): Promise<void> {
    fail((await (await asSomebody()).from('filters').insert({ project_id: projectId, name, query })).error);
  },
  async dropFilter(id: string): Promise<void> {
    fail((await (await asSomebody()).from('filters').delete().eq('id', id)).error);
  },

  // ---------------------------------------------------------------- projects and people

  async addProject({ name, key, steps }: { name: string; key: string; steps: string[] }): Promise<string> {
    const { data, error } = await (await asSomebody()).rpc('create_project', { p_name: name, p_key: key, p_steps: steps });
    fail(error);
    return slugOf({ id: data ?? '', key });
  },
  async changeProject(id: string, { name, about }: { name: string; about: string }): Promise<void> {
    fail((await (await asSomebody()).from('projects').update({ name, about }).eq('id', id)).error);
  },
  async removeProject(id: string): Promise<void> {
    fail((await (await asSomebody()).from('projects').delete().eq('id', id)).error);
  },
  async invite(projectId: string, role: Role, memberId?: string): Promise<string> {
    const { data, error } = await (await asSomebody()).rpc('invite', { p_project: projectId, p_role: role, p_member: memberId });
    fail(error);
    return data ?? '';
  },
  /** Asked before anybody joins, so it makes no guest of whoever only looks. */
  async peek(code: string): Promise<{ name: string; role: Role; as: string | null; people: number } | null> {
    const { data, error } = await (await database()).rpc('peek', { p_code: code });
    fail(error);
    return data as never;
  },
  async join(code: string): Promise<string | null> {
    const client = await asSomebody();
    const { data: id, error } = await client.rpc('join_project', { p_code: code });
    fail(error);
    const { data } = await client
      .from('projects')
      .select('id, key')
      .eq('id', id ?? '')
      .maybeSingle();
    return data && slugOf(data);
  },
  async addPerson(projectId: string, name: string): Promise<void> {
    fail((await (await asSomebody()).rpc('add_member', { p_project: projectId, p_name: name })).error);
  },
  async changePerson(id: string, { name, role, isGone }: { name?: string; role?: Role; isGone?: boolean }): Promise<void> {
    fail((await (await asSomebody()).rpc('change_member', { p_id: id, p_name: name, p_role: role, p_is_gone: isGone })).error);
  },

  async notices(): Promise<Notice[]> {
    const { data, error } = await (
      await asSomebody()
    )
      .from('notices')
      .select('id, project_id, kind, text, is_read, at, projects(id, key), issues(number, title), members(name, color)')
      .order('id', { ascending: false })
      .limit(50);
    fail(error);
    return (data ?? []).map(({ project_id, is_read, projects, issues, members, kind, ...notice }) => ({
      ...notice,
      kind: kind as Notice['kind'],
      projectId: project_id,
      projectKey: projects.key,
      number: issues.number,
      title: issues.title,
      from: members,
      isRead: is_read,
    }));
  },
  async readNotices(ids: number[]): Promise<void> {
    fail((await (await asSomebody()).from('notices').update({ is_read: true }).in('id', ids)).error);
  },
};

export type Whereabouts = { memberId: string; view: string; issue: number | null };
/** Follows a project: calls back when anything in it changes, and says who else is here and what they look at. */
export const followProject = (projectId: string, me: Whereabouts, onBeat: () => void, onPeople: (people: Whereabouts[]) => void) => {
  let isOver = false;
  let channel: ReturnType<Awaited<ReturnType<typeof database>>['channel']> | undefined;
  let mine = me;
  let isJoined = false;
  let hasMissed = false;
  void asSomebody()
    .then(async (client) => {
      await client.realtime.setAuth();
      if (isOver) return;
      channel = client.channel(`tracker:${projectId}`, { config: { private: true, presence: { key: me.memberId } } });
      channel
        .on('broadcast', { event: 'beat' }, onBeat)
        .on('presence', { event: 'sync' }, () => {
          const state = channel?.presenceState<Whereabouts>() ?? {};
          onPeople(
            Object.values(state)
              .flatMap((each) => each.slice(-1))
              .map(({ memberId, view, issue }) => ({ memberId, view, issue })),
          );
        })
        .subscribe((status) => {
          isJoined = status === 'SUBSCRIBED';
          if (!isJoined) {
            hasMissed = true;
            return;
          }
          // What happened while the line was down was not heard: it is read now.
          if (hasMissed) onBeat();
          hasMissed = false;
          void channel?.track(mine);
        });
    })
    // Without it, the screen is as it was when it was read; the next visit to the tab reads it again.
    .catch(() => undefined);
  return {
    say: (next: Whereabouts) => {
      mine = next;
      if (isJoined) void channel?.track(next);
    },
    stop: () => {
      isOver = true;
      void channel?.unsubscribe();
    },
  };
};
export const followNotices = (onNotice: () => void) => {
  let isOver = false;
  let stop = () => {
    isOver = true;
  };
  void asSomebody()
    .then(async (client) => {
      const { data } = await client.auth.getSession();
      await client.realtime.setAuth();
      if (isOver || !data.session) return;
      const channel = client
        .channel(`tracker-person:${data.session.user.id}`, { config: { private: true } })
        .on('broadcast', { event: 'notice' }, onNotice)
        .subscribe();
      stop = () => void channel.unsubscribe();
    })
    .catch(() => undefined);
  return () => stop();
};
