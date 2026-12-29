-- Kanban for teams: projects, their people, issues that move through a workflow, sprints, rules that run by
-- themselves, and a record of everything that changed, which is what the reports are drawn from.
create schema if not exists tracker;
grant usage on schema tracker to anon, authenticated;

create table tracker.projects (
  id uuid primary key default gen_random_uuid(),
  key text not null check (key ~ '^[A-Z][A-Z0-9]{1,5}$'),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  about text not null default '' check (char_length(about) <= 500),
  next_number int not null default 1,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
-- Somebody without an account can be on a team too: work is given to them, and they take their place when they join.
create table tracker.members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references tracker.projects on delete cascade,
  user_id uuid references auth.users on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  color smallint not null default 0 check (color between 0 and 7),
  role text not null default 'member' check (role in ('viewer', 'member', 'admin', 'owner')),
  is_gone boolean not null default false,
  created_at timestamptz not null default now(),
  unique (project_id, user_id),
  unique (id, project_id)
);
create index members_user on tracker.members (user_id);
create table tracker.invites (
  code text primary key,
  project_id uuid not null references tracker.projects on delete cascade,
  role text not null check (role in ('viewer', 'member', 'admin')),
  -- For one of those without an account: they come back as themselves, with their work.
  member_id uuid references tracker.members on delete cascade,
  expires_at timestamptz not null default now() + interval '14 days'
);
create table tracker.statuses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references tracker.projects on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  category text not null check (category in ('todo', 'doing', 'done')),
  wip int check (wip between 1 and 99),
  position double precision not null default 0,
  unique (id, project_id)
);
create index statuses_project on tracker.statuses (project_id, position);
create table tracker.sprints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references tracker.projects on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  goal text not null default '' check (char_length(goal) <= 300),
  state text not null default 'planned' check (state in ('planned', 'active', 'done')),
  starts_on date,
  ends_on date check (ends_on >= starts_on),
  -- What was promised when it began, and what came of it: later changes to the issues don't rewrite that.
  committed int,
  completed int,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, project_id)
);
create unique index sprints_one_active on tracker.sprints (project_id) where state = 'active';
create index sprints_project on tracker.sprints (project_id, created_at);

create function tracker.list_ok(p jsonb) returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 40 then false else not exists (
    select 1 from jsonb_array_elements(p) x
    where jsonb_typeof(x) <> 'object' or coalesce(char_length(x ->> 'text') not between 1 and 200, true) or coalesce(jsonb_typeof(x -> 'done') <> 'boolean', true) or x - 'id' - 'text' - 'done' <> '{}'
  ) end;
$$;
create table tracker.issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references tracker.projects on delete cascade,
  number int not null,
  type text not null default 'task' check (type in ('epic', 'story', 'task', 'bug')),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 20000),
  status_id uuid not null,
  priority smallint not null default 3 check (priority between 1 and 5),
  assignee_id uuid,
  reporter_id uuid,
  epic_id uuid,
  sprint_id uuid,
  points smallint check (points between 0 and 100),
  starts_on date,
  due_on date,
  labels text[] not null default '{}' check (cardinality(labels) <= 10 and char_length(array_to_string(labels, '')) <= 300 and array_position(labels, null) is null),
  checklist jsonb not null default '[]' check (tracker.list_ok(checklist)),
  rank double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  done_at timestamptz,
  check (type <> 'epic' or (epic_id is null and sprint_id is null)),
  check (epic_id <> id),
  unique (project_id, number),
  unique (id, project_id),
  -- Everything an issue points at is in its own project, whoever asks.
  foreign key (status_id, project_id) references tracker.statuses (id, project_id),
  foreign key (assignee_id, project_id) references tracker.members (id, project_id) on delete set null (assignee_id),
  foreign key (reporter_id, project_id) references tracker.members (id, project_id) on delete set null (reporter_id),
  foreign key (epic_id, project_id) references tracker.issues (id, project_id) on delete set null (epic_id),
  foreign key (sprint_id, project_id) references tracker.sprints (id, project_id) on delete set null (sprint_id)
);
create index issues_epic on tracker.issues (epic_id);
create index issues_sprint on tracker.issues (sprint_id);
create index issues_status on tracker.issues (status_id);
create index issues_assignee on tracker.issues (assignee_id);
create index issues_reporter on tracker.issues (reporter_id);
create table tracker.links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references tracker.projects on delete cascade,
  from_id uuid not null,
  to_id uuid not null check (to_id <> from_id),
  kind text not null check (kind in ('blocks', 'relates', 'duplicates')),
  unique (from_id, to_id, kind),
  foreign key (from_id, project_id) references tracker.issues (id, project_id) on delete cascade,
  foreign key (to_id, project_id) references tracker.issues (id, project_id) on delete cascade
);
create index links_project on tracker.links (project_id);
create index links_to on tracker.links (to_id);
create table tracker.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references tracker.projects on delete cascade,
  issue_id uuid not null,
  member_id uuid references tracker.members on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  rule text,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  foreign key (issue_id, project_id) references tracker.issues (id, project_id) on delete cascade
);
create index comments_issue on tracker.comments (issue_id, created_at);
create index comments_project on tracker.comments (project_id);
create index comments_member on tracker.comments (member_id);
create table tracker.events (
  id bigint generated always as identity primary key,
  project_id uuid not null references tracker.projects on delete cascade,
  issue_id uuid not null references tracker.issues on delete cascade,
  member_id uuid references tracker.members on delete set null,
  field text not null,
  before jsonb,
  after jsonb,
  rule text,
  at timestamptz not null default now()
);
create index events_project on tracker.events (project_id, at desc);
create index events_issue on tracker.events (issue_id, at);
create index events_member on tracker.events (member_id);
create table tracker.rules (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references tracker.projects on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  is_on boolean not null default true,
  -- {"on": "created" | "status" | "priority" | "comment", "to": …, "type": …}
  cause jsonb not null check (jsonb_typeof(cause) = 'object' and coalesce(cause ->> 'on' in ('created', 'status', 'priority', 'comment'), false) and pg_column_size(cause) < 1000),
  -- {"changes": {…}, "comment": "…", "finish": true}
  effect jsonb not null check (jsonb_typeof(effect) = 'object' and pg_column_size(effect) < 4000),
  runs int not null default 0,
  ran_at timestamptz,
  created_at timestamptz not null default now()
);
create index rules_project on tracker.rules (project_id);
create table tracker.filters (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references tracker.projects on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  query text not null check (char_length(query) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index filters_mine on tracker.filters (user_id, project_id);
create index filters_project on tracker.filters (project_id);
create table tracker.watchers (
  issue_id uuid not null references tracker.issues on delete cascade,
  member_id uuid not null references tracker.members on delete cascade,
  project_id uuid not null references tracker.projects on delete cascade,
  primary key (issue_id, member_id)
);
create index watchers_member on tracker.watchers (member_id);
create index watchers_project on tracker.watchers (project_id);
create table tracker.notices (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  project_id uuid not null references tracker.projects on delete cascade,
  issue_id uuid not null references tracker.issues on delete cascade,
  member_id uuid references tracker.members on delete set null,
  kind text not null check (kind in ('assigned', 'mentioned', 'commented', 'status')),
  text text not null default '',
  is_read boolean not null default false,
  at timestamptz not null default now()
);
create index notices_user on tracker.notices (user_id, id desc);
create index notices_issue on tracker.notices (issue_id);
create index notices_project on tracker.notices (project_id);
create index notices_member on tracker.notices (member_id);
create table tracker.greeted (user_id uuid primary key references auth.users on delete cascade);

-- ---------------------------------------------------------------- who may do what

create function tracker.me_in(p_project uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select id from tracker.members where project_id = p_project and user_id = (select auth.uid()) and not is_gone;
$$;
create function tracker.can(p_project uuid, p_role text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from tracker.members where project_id = p_project and user_id = (select auth.uid()) and not is_gone
    and array_position(array['viewer', 'member', 'admin', 'owner'], role) >= array_position(array['viewer', 'member', 'admin', 'owner'], p_role)
  );
$$;
create function tracker.need(p_project uuid, p_role text) returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not tracker.can(p_project, p_role) then raise exception 'forbidden' using errcode = '42501'; end if;
  return tracker.me_in(p_project);
end $$;
do $$
declare
  t text;
begin
  foreach t in array array['projects', 'members', 'invites', 'statuses', 'sprints', 'issues', 'links', 'comments', 'events', 'rules', 'filters', 'watchers', 'notices', 'greeted'] loop
    execute format('alter table tracker.%I enable row level security', t);
    if t in ('members', 'statuses', 'sprints', 'issues', 'links', 'comments', 'events', 'rules', 'watchers') then
      execute format('create policy "the team reads" on tracker.%I for select to authenticated using (tracker.can(project_id, ''viewer''))', t);
      execute format('grant select on tracker.%I to authenticated', t);
    end if;
  end loop;
end $$;
create policy "the team reads" on tracker.projects for select to authenticated using (tracker.can(id, 'viewer'));
create policy "admins change" on tracker.projects for update to authenticated using (tracker.can(id, 'admin')) with check (tracker.can(id, 'admin'));
create policy "the owner deletes" on tracker.projects for delete to authenticated using (tracker.can(id, 'owner'));
grant select, delete, update (name, about) on tracker.projects to authenticated;
create policy "admins see invites" on tracker.invites for select to authenticated using (tracker.can(project_id, 'admin'));
create policy "admins take invites back" on tracker.invites for delete to authenticated using (tracker.can(project_id, 'admin'));
grant select, delete on tracker.invites to authenticated;
create policy "admins add steps" on tracker.statuses for insert to authenticated with check (tracker.can(project_id, 'admin'));
create policy "admins change steps" on tracker.statuses for update to authenticated using (tracker.can(project_id, 'admin'));
grant insert (project_id, name, category, wip, position), update (name, category, wip, position) on tracker.statuses to authenticated;
create policy "members plan" on tracker.sprints for insert to authenticated with check (tracker.can(project_id, 'member'));
create policy "members replan" on tracker.sprints for update to authenticated using (tracker.can(project_id, 'member') and state <> 'done');
create policy "members drop a plan" on tracker.sprints for delete to authenticated using (tracker.can(project_id, 'member') and state = 'planned');
grant insert (project_id, name, goal, starts_on, ends_on), update (name, goal, starts_on, ends_on), delete on tracker.sprints to authenticated;
create policy "members link" on tracker.links for insert to authenticated with check (tracker.can(project_id, 'member'));
create policy "members unlink" on tracker.links for delete to authenticated using (tracker.can(project_id, 'member'));
grant insert (project_id, from_id, to_id, kind), delete on tracker.links to authenticated;
create policy "their own words" on tracker.comments for update to authenticated using (member_id = tracker.me_in(project_id)) with check (member_id = tracker.me_in(project_id));
create policy "their own words, or an admin" on tracker.comments for delete to authenticated using (member_id = tracker.me_in(project_id) or tracker.can(project_id, 'admin'));
grant update (body, edited_at), delete on tracker.comments to authenticated;
create policy "admins make rules" on tracker.rules for insert to authenticated with check (tracker.can(project_id, 'admin'));
create policy "admins change rules" on tracker.rules for update to authenticated using (tracker.can(project_id, 'admin'));
create policy "admins drop rules" on tracker.rules for delete to authenticated using (tracker.can(project_id, 'admin'));
grant insert (project_id, name, cause, effect), update (name, is_on, cause, effect), delete on tracker.rules to authenticated;
create policy "own filters" on tracker.filters to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and tracker.can(project_id, 'viewer'));
grant select, delete, insert (project_id, name, query) on tracker.filters to authenticated;
create policy "watch as yourself" on tracker.watchers for insert to authenticated with check (member_id = tracker.me_in(project_id));
create policy "stop watching" on tracker.watchers for delete to authenticated using (member_id = tracker.me_in(project_id));
grant insert, delete on tracker.watchers to authenticated;
create policy "own notices" on tracker.notices for select to authenticated using (user_id = (select auth.uid()));
create policy "read own notices" on tracker.notices for update to authenticated using (user_id = (select auth.uid()));
grant select, update (is_read) on tracker.notices to authenticated;

-- Whenever anything in a project changes, its open screens are told, and read again. Only that something did: what it was
-- they ask for themselves, and see as much of it as they may.
create function tracker.beat() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_project uuid;
begin
  for v_project in execute case tg_op when 'DELETE' then 'select distinct project_id from gone' else 'select distinct project_id from fresh' end loop
    perform realtime.send('{}', 'beat', 'tracker:' || v_project, true);
  end loop;
  return null;
end $$;
do $$
declare
  t text;
begin
  foreach t in array array['members', 'statuses', 'sprints', 'issues', 'links', 'comments', 'rules'] loop
    execute format('create trigger beat_new after insert on tracker.%I referencing new table as fresh for each statement execute function tracker.beat()', t);
    execute format('create trigger beat_changed after update on tracker.%I referencing new table as fresh for each statement execute function tracker.beat()', t);
    execute format('create trigger beat_gone after delete on tracker.%I referencing old table as gone for each statement execute function tracker.beat()', t);
  end loop;
end $$;
create function tracker.ring() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}', 'notice', 'tracker-person:' || new.user_id, true);
  return null;
end $$;
create trigger ring after insert on tracker.notices for each row execute function tracker.ring();
-- A project's channel is for its people: to hear it, and to say who is looking at what.
create policy "tracker: teams hear their project" on realtime.messages for select to authenticated
  using (case when realtime.topic() ~ '^tracker:[0-9a-f-]{36}$' then tracker.can(split_part(realtime.topic(), ':', 2)::uuid, 'viewer') else realtime.topic() = 'tracker-person:' || (select auth.uid()) end);
create policy "tracker: teams show where they are" on realtime.messages for insert to authenticated
  with check (case when realtime.topic() ~ '^tracker:[0-9a-f-]{36}$' then tracker.can(split_part(realtime.topic(), ':', 2)::uuid, 'viewer') and extension = 'presence' else false end);

-- ---------------------------------------------------------------- issues

create function tracker.notify(p_issue tracker.issues, p_kind text, p_actor uuid, p_text text, p_members uuid[]) returns void language sql security definer set search_path = '' as $$
  insert into tracker.notices (user_id, project_id, issue_id, member_id, kind, text)
  select distinct m.user_id, p_issue.project_id, p_issue.id, p_actor, p_kind, left(p_text, 200)
  from tracker.members m where m.id = any(p_members) and m.id is distinct from p_actor and m.user_id is not null and not m.is_gone;
$$;

-- What the rules of a project do about something that just happened to an issue. A rule can set another one off, three deep
-- at most: two that undo each other stop there.
create function tracker.apply(p_id uuid, p_changes jsonb, p_actor uuid, p_rule text default null, p_depth int default 0) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_old tracker.issues;
  v_new tracker.issues;
  v_before jsonb;
  v_after jsonb;
  v_field text;
  v_is_done boolean;
  c_fields constant text[] := array['title', 'description', 'type', 'status_id', 'priority', 'assignee_id', 'epic_id', 'sprint_id', 'points', 'starts_on', 'due_on', 'labels', 'checklist', 'rank'];
begin
  select * into v_old from tracker.issues where id = p_id for update;
  if not found then return; end if;
  select coalesce(jsonb_object_agg(key, value), '{}') into p_changes from jsonb_each(p_changes) where key = any(c_fields);
  v_new := jsonb_populate_record(v_old, p_changes);
  if v_new.type = 'epic' then
    v_new.epic_id := null;
    v_new.sprint_id := null;
  end if;
  if v_new.epic_id is distinct from v_old.epic_id and v_new.epic_id is not null and not exists (select 1 from tracker.issues where id = v_new.epic_id and type = 'epic') then
    raise exception 'not an epic' using errcode = 'P0001';
  end if;
  if v_new.sprint_id is distinct from v_old.sprint_id and exists (select 1 from tracker.sprints where id = v_new.sprint_id and state = 'done') then
    raise exception 'sprint is over' using errcode = 'P0001';
  end if;
  select category = 'done' into v_is_done from tracker.statuses where id = v_new.status_id;
  v_new.done_at := case when v_is_done then coalesce(v_old.done_at, now()) end;
  v_before := to_jsonb(v_old);
  v_after := to_jsonb(v_new);
  if v_before = v_after then return; end if;
  update tracker.issues set (title, description, type, status_id, priority, assignee_id, epic_id, sprint_id, points, starts_on, due_on, labels, checklist, rank, done_at, updated_at)
    = (v_new.title, v_new.description, v_new.type, v_new.status_id, v_new.priority, v_new.assignee_id, v_new.epic_id, v_new.sprint_id, v_new.points, v_new.starts_on, v_new.due_on, v_new.labels, v_new.checklist, v_new.rank, v_new.done_at, now())
  where id = p_id;
  foreach v_field in array c_fields loop
    continue when v_field = 'rank' or v_before -> v_field = v_after -> v_field;
    insert into tracker.events (project_id, issue_id, member_id, field, before, after, rule)
    values (v_old.project_id, p_id, p_actor, v_field, case when v_field = 'description' then null else v_before -> v_field end, case when v_field = 'description' then null else v_after -> v_field end, p_rule);
  end loop;
  if v_new.assignee_id is distinct from v_old.assignee_id then
    perform tracker.notify(v_new, 'assigned', p_actor, v_new.title, array[v_new.assignee_id]);
  end if;
  if v_new.status_id <> v_old.status_id then
    perform tracker.notify(v_new, 'status', p_actor, (select name from tracker.statuses where id = v_new.status_id), array(select member_id from tracker.watchers where issue_id = p_id) || v_new.assignee_id || v_new.reporter_id);
    perform tracker.run_rules(p_id, 'status', p_actor, p_depth);
  end if;
  if v_new.priority <> v_old.priority then perform tracker.run_rules(p_id, 'priority', p_actor, p_depth); end if;
end $$;

create function tracker.run_rules(p_id uuid, p_on text, p_actor uuid, p_depth int) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_issue tracker.issues;
  v_rule record;
  v_changes jsonb;
begin
  if p_depth >= 3 then return; end if;
  for v_rule in select r.* from tracker.rules r join tracker.issues i on i.project_id = r.project_id where i.id = p_id and r.is_on and r.cause ->> 'on' = p_on order by r.created_at loop
    select * into v_issue from tracker.issues where id = p_id;
    continue when v_rule.cause ->> 'type' is not null and v_rule.cause ->> 'type' <> v_issue.type;
    continue when p_on = 'status' and v_rule.cause ->> 'to' is not null and v_rule.cause ->> 'to' <> v_issue.status_id::text;
    continue when p_on = 'priority' and v_rule.cause ->> 'to' is not null and (v_rule.cause ->> 'to')::int <> v_issue.priority;
    -- A rule that points at something that is gone, or that can't be done, is passed over. It never stops the person.
    begin
      v_changes := coalesce(v_rule.effect -> 'changes', '{}');
      if v_changes ->> 'assignee_id' in ('reporter', 'actor') then
        v_changes := v_changes || jsonb_build_object('assignee_id', case v_changes ->> 'assignee_id' when 'reporter' then v_issue.reporter_id else p_actor end);
      end if;
      if v_changes ->> 'sprint_id' = 'active' then
        v_changes := v_changes || jsonb_build_object('sprint_id', (select id from tracker.sprints where project_id = v_issue.project_id and state = 'active'));
      end if;
      if v_changes ? 'labels' then
        v_changes := v_changes || jsonb_build_object('labels', (select jsonb_agg(distinct l) from (select unnest(v_issue.labels) l union select jsonb_array_elements_text(v_changes -> 'labels')) x));
      end if;
      if v_rule.effect -> 'finish' = 'true' then
        v_changes := v_changes || jsonb_build_object('checklist', (select coalesce(jsonb_agg(x || '{"done": true}'), '[]') from jsonb_array_elements(v_issue.checklist) x));
      end if;
      perform tracker.apply(p_id, v_changes, p_actor, v_rule.name, p_depth + 1);
      if char_length(btrim(coalesce(v_rule.effect ->> 'comment', ''))) between 1 and 5000 then
        insert into tracker.comments (project_id, issue_id, body, rule) values (v_issue.project_id, p_id, v_rule.effect ->> 'comment', v_rule.name);
      end if;
      update tracker.rules set runs = runs + 1, ran_at = now() where id = v_rule.id;
    exception when others then
      null;
    end;
  end loop;
end $$;

create function tracker.create_issue(p_project uuid, p_fields jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := tracker.need(p_project, 'member');
  v_number int;
  v_id uuid;
begin
  if (select count(*) from tracker.issues where project_id = p_project) >= 5000 then raise exception 'too many' using errcode = 'P0001'; end if;
  update tracker.projects set next_number = next_number + 1 where id = p_project returning next_number - 1 into v_number;
  insert into tracker.issues (project_id, number, title, status_id, reporter_id, rank)
  values (p_project, v_number, btrim(p_fields ->> 'title'), (select id from tracker.statuses where project_id = p_project order by position limit 1), v_me,
    (select coalesce(max(rank), 0) + 1000 from tracker.issues where project_id = p_project))
  returning id into v_id;
  insert into tracker.events (project_id, issue_id, member_id, field) values (p_project, v_id, v_me, 'created');
  insert into tracker.watchers (issue_id, member_id, project_id) values (v_id, v_me, p_project);
  perform tracker.apply(v_id, p_fields - 'title', v_me);
  perform tracker.run_rules(v_id, 'created', v_me, 0);
  return v_number;
end $$;

-- The same change for one or for many. `p_ranks` gives each its own place, when they were moved.
create function tracker.change_issues(p_ids uuid[], p_changes jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_project uuid;
begin
  if cardinality(p_ids) > 500 then raise exception 'too many' using errcode = 'P0001'; end if;
  for v_id, v_project in select id, project_id from tracker.issues where id = any(p_ids) order by rank loop
    perform tracker.apply(v_id, p_changes, tracker.need(v_project, 'member'));
  end loop;
end $$;
-- Puts an issue between two others. When there is no room left between them, the whole project is spaced out again.
create function tracker.move_issue(p_id uuid, p_after uuid, p_before uuid, p_changes jsonb default '{}') returns void language plpgsql security definer set search_path = '' as $$
declare
  v_project uuid := (select project_id from tracker.issues where id = p_id);
  v_me uuid := tracker.need(v_project, 'member');
  v_low double precision;
  v_high double precision;
begin
  perform 1 from tracker.projects where id = v_project for update;
  for i in 1..2 loop
    select rank into v_low from tracker.issues where id = p_after and project_id = v_project;
    select rank into v_high from tracker.issues where id = p_before and project_id = v_project;
    v_low := coalesce(v_low, v_high - 1000, 0);
    v_high := coalesce(v_high, v_low + 2000);
    exit when v_high - v_low > 0.0001 or i = 2;
    update tracker.issues x set rank = y.place * 1000 from (select id, row_number() over (order by rank, number) place from tracker.issues where project_id = v_project) y where y.id = x.id;
  end loop;
  perform tracker.apply(p_id, (p_changes - 'rank') || jsonb_build_object('rank', (v_low + v_high) / 2), v_me);
end $$;
create function tracker.delete_issues(p_ids uuid[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform tracker.need(project_id, 'member') from (select distinct project_id from tracker.issues where id = any(p_ids)) x;
  delete from tracker.issues where id = any(p_ids);
end $$;

create function tracker.add_comment(p_issue uuid, p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_issue tracker.issues;
  v_me uuid;
  v_called uuid[];
begin
  select * into v_issue from tracker.issues where id = p_issue;
  v_me := tracker.need(v_issue.project_id, 'member');
  insert into tracker.comments (project_id, issue_id, member_id, body) values (v_issue.project_id, p_issue, v_me, btrim(p_body));
  insert into tracker.watchers (issue_id, member_id, project_id) values (p_issue, v_me, v_issue.project_id) on conflict do nothing;
  v_called := array(select id from tracker.members where project_id = v_issue.project_id and not is_gone and p_body like '%@[' || name || ']%');
  perform tracker.notify(v_issue, 'mentioned', v_me, p_body, v_called);
  perform tracker.notify(v_issue, 'commented', v_me, p_body, array(select x from unnest(array(select member_id from tracker.watchers where issue_id = p_issue) || v_issue.assignee_id) x where x <> all(v_called)));
  perform tracker.run_rules(p_issue, 'comment', v_me, 0);
end $$;

-- ---------------------------------------------------------------- sprints and steps

create function tracker.start_sprint(p_id uuid, p_ends date) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_sprint tracker.sprints;
begin
  select * into v_sprint from tracker.sprints where id = p_id for update;
  perform tracker.need(v_sprint.project_id, 'member');
  if v_sprint.state <> 'planned' then raise exception 'not planned' using errcode = 'P0001'; end if;
  if exists (select 1 from tracker.sprints where project_id = v_sprint.project_id and state = 'active') then raise exception 'one at a time' using errcode = 'P0001'; end if;
  update tracker.sprints set state = 'active', starts_on = current_date, ends_on = greatest(p_ends, current_date + 1), committed = (select coalesce(sum(points), 0) from tracker.issues where sprint_id = p_id) where id = p_id;
end $$;
-- Ends a sprint. What isn't done goes to another one, or back to the backlog.
create function tracker.end_sprint(p_id uuid, p_to uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_sprint tracker.sprints;
  v_me uuid;
  v_issue uuid;
begin
  select * into v_sprint from tracker.sprints where id = p_id for update;
  v_me := tracker.need(v_sprint.project_id, 'member');
  if v_sprint.state <> 'active' then raise exception 'not active' using errcode = 'P0001'; end if;
  for v_issue in select id from tracker.issues where sprint_id = p_id and done_at is null loop
    perform tracker.apply(v_issue, jsonb_build_object('sprint_id', p_to), v_me);
  end loop;
  update tracker.sprints set state = 'done', closed_at = now(), completed = (select coalesce(sum(points), 0) from tracker.issues where sprint_id = p_id) where id = p_id;
end $$;
create function tracker.remove_status(p_id uuid, p_to uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_project uuid := (select project_id from tracker.statuses where id = p_id);
  v_me uuid := tracker.need(v_project, 'admin');
  v_issue uuid;
begin
  if p_to = p_id or not exists (select 1 from tracker.statuses where id = p_to and project_id = v_project) then raise exception 'where to' using errcode = 'P0001'; end if;
  for v_issue in select id from tracker.issues where status_id = p_id loop
    perform tracker.apply(v_issue, jsonb_build_object('status_id', p_to), v_me, null, 3);
  end loop;
  delete from tracker.statuses where id = p_id;
end $$;

-- ---------------------------------------------------------------- projects and people

create function tracker.my_name() returns text language sql stable security definer set search_path = '' as $$
  select left(coalesce(nullif(btrim(raw_user_meta_data ->> 'display_name'), ''), nullif(split_part(email, '@', 1), ''), 'Guest'), 60) from auth.users where id = (select auth.uid());
$$;
create function tracker.create_project(p_name text, p_key text, p_steps text[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'signed out' using errcode = '42501'; end if;
  if (select count(*) from tracker.members where user_id = (select auth.uid()) and role = 'owner') >= 20 then raise exception 'too many' using errcode = 'P0001'; end if;
  if cardinality(p_steps) not between 2 and 12 then raise exception 'steps' using errcode = 'P0001'; end if;
  insert into tracker.projects (name, key) values (btrim(p_name), upper(p_key)) returning id into v_id;
  insert into tracker.members (project_id, user_id, name, role) values (v_id, (select auth.uid()), tracker.my_name(), 'owner');
  insert into tracker.statuses (project_id, name, category, position)
  select v_id, s, case when n = 1 then 'todo' when n = cardinality(p_steps) then 'done' else 'doing' end, n * 1000 from unnest(p_steps) with ordinality x(s, n);
  return v_id;
end $$;
create function tracker.invite(p_project uuid, p_role text, p_member uuid default null) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
begin
  perform tracker.need(p_project, 'admin');
  if p_member is not null and not exists (select 1 from tracker.members where id = p_member and project_id = p_project and user_id is null) then raise exception 'has an account' using errcode = 'P0001'; end if;
  insert into tracker.invites (code, project_id, role, member_id)
  values ((select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + get_byte(uuid_send(gen_random_uuid()), 0) % 31, 1), '') from generate_series(1, 14)), p_project, p_role, p_member) returning code into v_code;
  return v_code;
end $$;
create function tracker.peek(p_code text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', p.name, 'role', i.role, 'as', m.name, 'people', (select count(*) from tracker.members x where x.project_id = p.id and not x.is_gone))
  from tracker.invites i join tracker.projects p on p.id = i.project_id left join tracker.members m on m.id = i.member_id where i.code = p_code and i.expires_at > now();
$$;
create function tracker.join_project(p_code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_invite tracker.invites;
begin
  if v_user is null then raise exception 'signed out' using errcode = '42501'; end if;
  select * into v_invite from tracker.invites where code = p_code and expires_at > now();
  if not found then raise exception 'over' using errcode = 'P0001'; end if;
  if exists (select 1 from tracker.members where project_id = v_invite.project_id and user_id = v_user) then
    update tracker.members set is_gone = false, role = case when is_gone then v_invite.role else role end where project_id = v_invite.project_id and user_id = v_user;
  elsif v_invite.member_id is not null then
    update tracker.members set user_id = v_user, role = v_invite.role, is_gone = false where id = v_invite.member_id and user_id is null;
    if not found then raise exception 'over' using errcode = 'P0001'; end if;
    delete from tracker.invites where code = p_code;
  else
    if (select count(*) from tracker.members where project_id = v_invite.project_id) >= 100 then raise exception 'too many' using errcode = 'P0001'; end if;
    insert into tracker.members (project_id, user_id, name, role, color)
    values (v_invite.project_id, v_user, tracker.my_name(), v_invite.role, (select count(*) % 8 from tracker.members where project_id = v_invite.project_id));
  end if;
  return v_invite.project_id;
end $$;
create function tracker.add_member(p_project uuid, p_name text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform tracker.need(p_project, 'admin');
  if (select count(*) from tracker.members where project_id = p_project) >= 100 then raise exception 'too many' using errcode = 'P0001'; end if;
  insert into tracker.members (project_id, name, color) values (p_project, btrim(p_name), (select count(*) % 8 from tracker.members where project_id = p_project));
end $$;
-- An admin changes the others, never the owner; people change their own name, and may leave. Who left stays on what they did.
create function tracker.change_member(p_id uuid, p_name text default null, p_role text default null, p_is_gone boolean default null) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_member tracker.members;
  v_is_me boolean;
begin
  select * into v_member from tracker.members where id = p_id for update;
  v_is_me := v_member.user_id = (select auth.uid()) and not v_member.is_gone;
  if v_member.role = 'owner' and (p_role is not null or p_is_gone) then raise exception 'the owner stays' using errcode = 'P0001'; end if;
  if p_role is not null or not coalesce(v_is_me, false) then perform tracker.need(v_member.project_id, 'admin'); end if;
  if p_role = 'owner' then raise exception 'one owner' using errcode = 'P0001'; end if;
  update tracker.members set name = coalesce(btrim(p_name), name), role = coalesce(p_role, role), is_gone = coalesce(p_is_gone, is_gone) where id = p_id;
end $$;

-- Everything a person has, in one question, for the first page.
create function tracker.home() returns jsonb language sql stable security definer set search_path = '' as $$
  with mine as (select id member_id, project_id, role from tracker.members where user_id = (select auth.uid()) and not is_gone)
  select jsonb_build_object(
    'projects', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'key', p.key, 'name', p.name, 'role', mine.role,
      'open', (select count(*) from tracker.issues i where i.project_id = p.id and i.done_at is null and i.type <> 'epic'),
      'done', (select count(*) from tracker.issues i where i.project_id = p.id and i.done_at is not null and i.type <> 'epic'),
      'people', (select jsonb_agg(jsonb_build_object('name', m.name, 'color', m.color) order by m.created_at) from tracker.members m where m.project_id = p.id and not m.is_gone)) order by p.created_at)
      from mine join tracker.projects p on p.id = mine.project_id), '[]'),
    'work', coalesce((select jsonb_agg(x order by x ->> 'due', (x ->> 'priority')::int desc) from (
      select jsonb_build_object('id', i.id, 'project', p.id, 'key', p.key, 'number', i.number, 'type', i.type, 'title', i.title, 'priority', i.priority, 'due', i.due_on, 'status', s.name, 'category', s.category) x
      from mine join tracker.issues i on i.assignee_id = mine.member_id and i.done_at is null and i.type <> 'epic' join tracker.projects p on p.id = i.project_id join tracker.statuses s on s.id = i.status_id
      order by i.due_on, i.priority desc limit 50) w), '[]')
  );
$$;

-- ---------------------------------------------------------------- a team that has been at it for a while

create function tracker.start(p_lang text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_ar boolean := p_lang = 'ar';
  v_project uuid;
  v_people uuid[];
  v_steps uuid[];
  v_sprints uuid[] := '{}';
  v_id uuid;
begin
  if v_user is null then raise exception 'signed out' using errcode = '42501'; end if;
  insert into tracker.greeted (user_id) values (v_user) on conflict do nothing;
  if not found or not (select coalesce(is_anonymous, false) from auth.users where id = v_user) or exists (select 1 from tracker.members where user_id = v_user) then return; end if;
  insert into tracker.projects (key, name, about, is_sample, next_number, created_at)
  values ('WAS', case when v_ar then 'وصلة' else 'Wasla' end, case when v_ar then 'أبلكيشن توصيل طلبات: الدفع، والتتبع، وحساب المندوبين.' else 'A delivery app: paying, following the order, and the couriers’ money.' end, true, 41, now() - interval '75 days') returning id into v_project;
  foreach v_id in array array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()] loop
    v_people := v_people || v_id;
  end loop;
  insert into tracker.members (id, project_id, user_id, name, color, role, created_at) values
    (v_people[1], v_project, v_user, case when v_ar then 'إنت' else 'You' end, 0, 'owner', now() - interval '75 days'),
    (v_people[2], v_project, null, case when v_ar then 'عمر عادل' else 'Omar Adel' end, 1, 'admin', now() - interval '74 days'),
    (v_people[3], v_project, null, case when v_ar then 'كريم سمير' else 'Karim Samir' end, 2, 'member', now() - interval '73 days'),
    (v_people[4], v_project, null, case when v_ar then 'يوسف نبيل' else 'Youssef Nabil' end, 3, 'member', now() - interval '72 days');
  v_steps := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  insert into tracker.statuses (id, project_id, name, category, wip, position) values
    (v_steps[1], v_project, case when v_ar then 'هنعمله' else 'To do' end, 'todo', null, 1000),
    (v_steps[2], v_project, case when v_ar then 'شغالين' else 'Doing' end, 'doing', 4, 2000),
    (v_steps[3], v_project, case when v_ar then 'مراجعة' else 'Review' end, 'doing', 3, 3000),
    (v_steps[4], v_project, case when v_ar then 'خلص' else 'Done' end, 'done', null, 4000);
  for n in 1..5 loop
    insert into tracker.sprints (project_id, name, goal, state, starts_on, ends_on, committed, completed, closed_at, created_at)
    values (v_project, (case when v_ar then 'سبرنت ' else 'Sprint ' end) || n,
      (case when v_ar then array['الدفع شغال من أوله لآخره', 'المندوب باين على الخريطة', 'مفيش مفاجآت بعد الطلب', 'كل طرق الدفع اللي الناس بتسأل عليها', 'المندوب ياخد فلوسه لوحده'] else array['Paying works from end to end', 'The courier shows on the map', 'No surprises after ordering', 'Every way to pay that people ask for', 'Couriers cash out by themselves'] end)[n],
      case when n < 4 then 'done' when n = 4 then 'active' else 'planned' end,
      case when n < 5 then current_date - (68 - (n - 1) * 15 - case when n = 4 then 15 else 0 end) end,
      case when n < 5 then current_date - (54 - (n - 1) * 15 - case when n = 4 then 15 else 0 end) end,
      (array[16, 22, 20, 35])[n], (array[13, 24, 16])[n],
      case when n < 4 then now() - make_interval(days => 54 - (n - 1) * 15) end, now() - make_interval(days => 80 - n)) returning id into v_id;
    v_sprints := v_sprints || v_id;
  end loop;
  -- The first three are over: their dates say so, and nothing of them is moved again.
  insert into tracker.issues (project_id, number, type, title, status_id, priority, assignee_id, reporter_id, sprint_id, points, labels, rank, created_at, updated_at, done_at, due_on, starts_on)
  select v_project, n, type, case when v_ar then ar else en end, v_steps[step + 1], priority, v_people[who], v_people[1 + n % 4], case when sprint > 0 then v_sprints[sprint] end, points,
    case when labels = '' then '{}' else string_to_array(labels, ',') end, n * 1000, now() - make_interval(days => ago, hours => n % 7), now() - make_interval(days => coalesce(done, least(ago, n % 5)), hours => n % 5),
    now() - make_interval(days => done, hours => n % 5), current_date + due, current_date + starts
  from (values
    (1, 'epic', 'Checkout people finish', 'دفع الناس بتكمّله', 1, 4, 1, null, 0, null, 'payments', 74, null, 18, -60),
    (2, 'epic', 'Know where the order is', 'اعرف الأوردر فين', 1, 4, 2, null, 0, null, 'tracking', 70, null, 40, -38),
    (3, 'epic', 'Couriers get paid on time', 'المندوب ياخد فلوسه في معاده', 0, 3, 3, null, 0, null, 'couriers', 50, null, 75, 10),
    (4, 'story', 'Pay with a saved card', 'الدفع بكارت محفوظ', 3, 4, 1, 5, 1, 1, 'payments', 72, 56, null, null),
    (5, 'story', 'Pay cash on delivery', 'الدفع عند الاستلام', 3, 3, 2, 3, 1, 1, 'payments', 72, 54, null, null),
    (6, 'task', 'Move prices to the server', 'الأسعار تيجي من السيرفر', 3, 4, 3, 3, 1, 1, 'backend', 71, 58, null, null),
    (7, 'bug', 'The total is wrong with two discounts', 'الإجمالي غلط مع خصمين', 3, 5, 1, 2, 1, 1, 'payments', 66, 55, null, null),
    (8, 'story', 'See the courier on a map', 'المندوب على الخريطة', 3, 4, 2, 8, 2, 2, 'tracking,maps', 62, 42, null, null),
    (9, 'task', 'Send the courier’s place every ten seconds', 'ابعت مكان المندوب كل عشر ثواني', 3, 4, 3, 5, 2, 2, 'backend,maps', 62, 44, null, null),
    (10, 'story', 'A code to hand the order over', 'كود لتسليم الأوردر', 3, 3, 1, 3, 2, 2, 'tracking', 60, 41, null, null),
    (11, 'bug', 'The map drains the battery', 'الخريطة بتاكل البطارية', 3, 4, 2, 3, 2, 2, 'maps,mobile', 55, 40, null, null),
    (12, 'task', 'Load test for Ramadan', 'اختبار ضغط لرمضان', 3, 3, 3, 5, 2, null, 'backend', 58, 43, null, null),
    (13, 'story', 'Tell me when it is five minutes away', 'قولي لما يبقى على خمس دقايق', 3, 3, 2, 5, 3, 2, 'tracking,mobile', 48, 28, null, null),
    (14, 'story', 'Change the address after ordering', 'غيّر العنوان بعد الطلب', 3, 3, 1, 5, 3, 1, 'mobile', 47, 27, null, null),
    (15, 'bug', 'Arabic names are cut on the receipt', 'الأسماء العربي بتتقص في الفاتورة', 3, 2, 4, 1, 3, 1, 'payments', 45, 31, null, null),
    (16, 'task', 'Keep card numbers out of the logs', 'أرقام الكروت ما تتكتبش في اللوج', 3, 5, 3, 2, 3, 1, 'backend,security', 44, 32, null, null),
    (17, 'story', 'Rate the courier', 'قيّم المندوب', 3, 2, 4, 3, 3, 2, 'couriers', 46, 26, null, null),
    (18, 'bug', 'The app freezes when the network drops', 'الأبلكيشن بيعلّق لما النت يقطع', 3, 5, 2, 3, 4, 2, 'mobile', 16, 3, null, null),
    (19, 'story', 'Pay with a wallet', 'الدفع بالمحفظة', 3, 4, 1, 5, 4, 1, 'payments', 24, 2, 2, -7),
    (20, 'story', 'Split the bill with a friend', 'قسّم الحساب مع صاحبك', 2, 3, 4, 5, 4, 1, 'payments', 22, null, 4, -5),
    (21, 'bug', 'Paying twice after going back', 'بيدفع مرتين لو رجع', 2, 5, 1, 3, 4, 1, 'payments', 9, null, 1, -3),
    (22, 'story', 'Follow the order without the app', 'تابع الأوردر من غير الأبلكيشن', 1, 3, 2, 5, 4, 2, 'tracking', 21, null, 5, -4),
    (23, 'task', 'Draw the route on the map once', 'ارسم الطريق على الخريطة مرة واحدة', 1, 2, 3, 2, 4, 2, 'maps', 14, null, null, null),
    (24, 'story', 'Reorder the last meal in one press', 'اطلب آخر أكلة بدوسة', 1, 3, 4, 3, 4, 1, 'mobile', 19, null, 6, -2),
    (25, 'bug', 'The code arrives late on some networks', 'الكود بيوصل متأخر على شبكات معينة', 0, 4, 2, 2, 4, 2, 'tracking', 7, null, 3, null),
    (26, 'task', 'Delete places older than a month', 'امسح الأماكن الأقدم من شهر', 0, 3, 3, 2, 4, 2, 'backend,security', 18, null, null, null),
    (27, 'story', 'Words for every payment error', 'كلام واضح لكل غلطة دفع', 0, 3, 4, 3, 4, 1, 'payments', 17, null, 6, null),
    (28, 'story', 'A weekly statement for couriers', 'كشف حساب أسبوعي للمندوب', 0, 3, 1, 5, 5, 3, 'couriers', 15, null, 20, 8),
    (29, 'story', 'Cash the balance out any day', 'اسحب الرصيد في أي يوم', 0, 4, 3, 8, 5, 3, 'couriers,payments', 15, null, 24, 10),
    (30, 'task', 'Match the bank’s file every night', 'طابق ملف البنك كل ليلة', 0, 3, 3, 5, 5, 3, 'backend', 14, null, null, null),
    (31, 'bug', 'Tips are missing from the total', 'البقشيش مش في الإجمالي', 0, 4, 1, 2, 5, 3, 'couriers,payments', 6, null, null, null),
    (32, 'story', 'A map of busy streets', 'خريطة للشوارع الزحمة', 0, 2, null, 8, 0, 3, 'couriers,maps', 12, null, null, null),
    (33, 'story', 'Order for somebody else', 'اطلب لحد تاني', 0, 2, null, 5, 0, 1, 'mobile', 11, null, null, null),
    (34, 'task', 'Try the new map provider', 'جرّب شركة خرايط تانية', 0, 2, 2, 3, 0, 2, 'maps', 11, null, null, null),
    (35, 'bug', 'Dark mode hides the promo code', 'الوضع الليلي مخبي كود الخصم', 0, 1, null, 1, 0, 1, 'mobile', 8, null, null, null),
    (36, 'story', 'Gift cards', 'كروت هدايا', 0, 1, null, 8, 0, 1, 'payments', 10, null, null, null),
    (37, 'task', 'Write down how we release', 'اكتب بننزّل إزاي', 0, 2, 4, 2, 0, null, '', 10, null, null, null),
    (38, 'story', 'Schedule an order for tomorrow', 'احجز أوردر لبكرة', 0, 3, null, 5, 0, 2, 'mobile', 5, null, null, null),
    (39, 'bug', 'Two couriers got the same order', 'مندوبين خدوا نفس الأوردر', 0, 5, null, 3, 0, 2, 'backend', 1, null, null, null),
    (40, 'story', 'Points for loyal customers', 'نقط للعملا الدايمين', 0, 1, null, 13, 0, 1, '', 4, null, null, null)
  ) x(n, type, en, ar, step, priority, who, points, sprint, epic, labels, ago, done, due, starts);
  update tracker.issues i set epic_id = e.id from tracker.issues e, (values (4, 1), (5, 1), (6, 1), (7, 1), (8, 2), (9, 2), (10, 2), (11, 2), (13, 2), (14, 1), (15, 1), (16, 1), (17, 2), (18, 2), (19, 1), (20, 1), (21, 1), (22, 2), (23, 2), (24, 1), (25, 2), (26, 2), (27, 1), (28, 3), (29, 3), (30, 3), (31, 3), (32, 3), (33, 1), (34, 2), (35, 1), (36, 1), (38, 2), (39, 2), (40, 1)) x(n, epic)
  where i.project_id = v_project and e.project_id = v_project and i.number = x.n and e.number = x.epic;
  -- What happened, day by day: the reports are drawn from this.
  insert into tracker.events (project_id, issue_id, member_id, field, before, after, at)
  select v_project, i.id, v_people[1 + (i.number + k) % 4], case when k = 0 then 'created' else 'status_id' end,
    case when k > 0 then to_jsonb(v_steps[k]) end, case when k > 0 then to_jsonb(v_steps[k + 1]) end,
    case when k = 0 then i.created_at else least(now() - interval '20 minutes', greatest(i.created_at + interval '1 hour', coalesce(i.done_at, now() - make_interval(hours => (i.number * 7) % 40)) - make_interval(hours => (s.step - k) * (14 + i.number % 5 * 9)))) end
  from tracker.issues i, lateral (select array_position(v_steps, i.status_id) - 1 step) s, generate_series(0, s.step) k where i.project_id = v_project;
  insert into tracker.links (project_id, from_id, to_id, kind)
  select v_project, a.id, b.id, x.kind from (values (21, 20, 'blocks'), (26, 22, 'blocks'), (30, 28, 'blocks'), (30, 29, 'blocks'), (31, 28, 'relates'), (39, 25, 'relates')) x(a, b, kind)
  join tracker.issues a on a.project_id = v_project and a.number = x.a join tracker.issues b on b.project_id = v_project and b.number = x.b;
  update tracker.issues set description = case when v_ar then E'لو حد داس **رجوع** بعد ما الدفع يبدأ، وبعدين دفع تاني، الفلوس بتتسحب مرتين.\n\n### إزاي تحصل\n1. اختار كارت محفوظ\n2. دوس ادفع، وبعدها رجوع على طول\n3. ادفع تاني\n\n### المفروض\nالدفعة التانية تترفض لو الأولى لسه شغالة.' else E'When somebody presses **back** while a payment is on its way, and pays again, they are charged twice.\n\n### How to see it\n1. Choose a saved card\n2. Press pay, then back at once\n3. Pay again\n\n### What should happen\nThe second payment is refused while the first is still on its way.' end,
    checklist = case when v_ar then '[{"id": "a", "text": "رقم واحد لكل محاولة دفع", "done": true}, {"id": "b", "text": "السيرفر يرفض المتكرر", "done": true}, {"id": "c", "text": "رجّع الفلوس للي اتسحب منه مرتين", "done": false}]' else '[{"id": "a", "text": "One key for each attempt to pay", "done": true}, {"id": "b", "text": "The server refuses a second one", "done": true}, {"id": "c", "text": "Refund those who were charged twice", "done": false}]' end::jsonb
  where project_id = v_project and number = 21;
  update tracker.issues set checklist = case when v_ar then '[{"id": "a", "text": "صفحة بلينك لكل أوردر", "done": true}, {"id": "b", "text": "رسالة فيها اللينك", "done": false}]' else '[{"id": "a", "text": "A page with a link for each order", "done": true}, {"id": "b", "text": "A message with that link", "done": false}]' end::jsonb where project_id = v_project and number = 22;
  insert into tracker.comments (project_id, issue_id, member_id, body, created_at)
  select v_project, i.id, v_people[x.who], case when v_ar then x.ar else x.en end, now() - make_interval(hours => x.ago) from (values
    (21, 3, 'I can make it happen every time on a slow network.', 'بتحصل معايا كل مرة لو النت بطيء.', 50),
    (21, 2, 'The key has to come from the app, not the server: the server never sees the first try as finished.', 'الرقم لازم ييجي من الأبلكيشن مش السيرفر: السيرفر مش بيشوف المحاولة الأولى خلصت.', 30),
    (21, 1, 'Fixed on my side. Can you try it again?', 'اتصلحت عندي. جرّبها تاني؟', 5),
    (22, 4, 'Should the link still work after delivery?', 'اللينك يفضل شغال بعد التسليم؟', 26),
    (39, 3, 'Happened twice last night, both near closing time.', 'حصلت مرتين امبارح بالليل، والاتنين قرب القفل.', 9)
  ) x(n, who, en, ar, ago) join tracker.issues i on i.project_id = v_project and i.number = x.n;
  insert into tracker.watchers (issue_id, member_id, project_id) select id, v_people[1], v_project from tracker.issues where project_id = v_project and number in (20, 21, 22, 39);
  insert into tracker.notices (user_id, project_id, issue_id, member_id, kind, text, at)
  select v_user, v_project, i.id, v_people[x.who], x.kind, case when v_ar then x.ar else x.en end, now() - make_interval(hours => x.ago) from (values
    (21, 2, 'commented', 'The key has to come from the app, not the server.', 'الرقم لازم ييجي من الأبلكيشن مش السيرفر.', 30), (31, 2, 'assigned', 'Tips are missing from the total', 'البقشيش مش في الإجمالي', 20), (39, 3, 'commented', 'Happened twice last night, both near closing time.', 'حصلت مرتين امبارح بالليل، والاتنين قرب القفل.', 9)
  ) x(n, who, kind, en, ar, ago) join tracker.issues i on i.project_id = v_project and i.number = x.n order by x.ago desc;
  insert into tracker.rules (project_id, name, cause, effect, runs, ran_at) values
    (v_project, case when v_ar then 'اللي خلص، قايمته كلها خلصت' else 'Done means the checklist too' end, jsonb_build_object('on', 'status', 'to', v_steps[4]), '{"finish": true}', 14, now() - interval '2 days'),
    (v_project, case when v_ar then 'المشكلة العاجلة تدخل السبرنت على طول' else 'Urgent bugs go straight into the sprint' end, '{"on": "priority", "to": 5, "type": "bug"}', '{"changes": {"sprint_id": "active", "labels": ["urgent"]}}', 3, now() - interval '9 days');
  insert into tracker.filters (project_id, user_id, name, query) values
    (v_project, v_user, case when v_ar then 'مشاكل مفتوحة' else 'Open bugs' end, 'type = bug and status != done order by priority desc'),
    (v_project, v_user, case when v_ar then 'عليّا الأسبوع ده' else 'Mine this week' end, 'assignee = me and due <= 7d and status != done order by due');
end $$;

revoke execute on all functions in schema tracker from public;
grant execute on function tracker.can, tracker.me_in, tracker.list_ok to authenticated;
grant execute on function tracker.start, tracker.home, tracker.create_project, tracker.create_issue, tracker.change_issues, tracker.move_issue, tracker.delete_issues, tracker.add_comment, tracker.start_sprint, tracker.end_sprint, tracker.remove_status, tracker.invite, tracker.join_project, tracker.add_member, tracker.change_member to authenticated;
grant execute on function tracker.peek to anon, authenticated;
