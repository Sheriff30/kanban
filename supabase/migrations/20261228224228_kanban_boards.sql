-- Kanban, in its own schema: the Supabase project is shared by the portfolio's apps.
create schema if not exists kanban;
grant usage on schema kanban to anon, authenticated, service_role;

-- Ids are made in the browser, so a change shows at once and sending it twice does no harm.
create table kanban.boards (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  position integer not null,
  created_at timestamptz not null default now()
);
create table kanban.columns (
  id uuid primary key,
  board_id uuid not null references kanban.boards (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  position integer not null
);

-- A task's own list: up to thirty of { id, title, isDone }, and nothing else.
create function kanban.subtasks_ok(subtasks jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  subtask jsonb;
begin
  if jsonb_typeof(subtasks) <> 'array' or jsonb_array_length(subtasks) > 30 then return false; end if;
  for subtask in select * from jsonb_array_elements(subtasks) loop
    if jsonb_typeof(subtask) <> 'object' or subtask - 'id' - 'title' - 'isDone' <> '{}'::jsonb then return false; end if;
    if jsonb_typeof(subtask -> 'id') is distinct from 'string' or char_length(subtask ->> 'id') > 36 then return false; end if;
    if jsonb_typeof(subtask -> 'title') is distinct from 'string' or char_length(subtask ->> 'title') not between 1 and 200 then return false; end if;
    if jsonb_typeof(subtask -> 'isDone') is distinct from 'boolean' then return false; end if;
  end loop;
  return true;
end;
$$;

create table kanban.tasks (
  id uuid primary key,
  column_id uuid not null references kanban.columns (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  subtasks jsonb not null default '[]' check (kanban.subtasks_ok(subtasks)),
  position integer not null
);
create index boards_user_id_idx on kanban.boards (user_id, position);
create index columns_board_id_idx on kanban.columns (board_id, position);
create index tasks_column_id_idx on kanban.tasks (column_id, position);

alter table kanban.boards enable row level security;
alter table kanban.columns enable row level security;
alter table kanban.tasks enable row level security;

-- Read directly, written only through the functions below.
grant select on kanban.boards, kanban.columns, kanban.tasks to authenticated;
create policy "People see their own boards" on kanban.boards for select to authenticated using (user_id = (select auth.uid()));
create policy "People see their own columns" on kanban.columns for select to authenticated
  using (exists (select 1 from kanban.boards b where b.id = board_id and b.user_id = (select auth.uid())));
create policy "People see their own tasks" on kanban.tasks for select to authenticated
  using (exists (
    select 1 from kanban.columns c join kanban.boards b on b.id = c.board_id where c.id = column_id and b.user_id = (select auth.uid())
  ));

-- Everything a person writes waits its turn, so places never clash and limits can't be raced past.
create function kanban.take_turn() returns uuid
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'unknown' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('kanban' || auth.uid()::text, 0));
  return auth.uid();
end;
$$;

create function kanban.owns_column(person uuid, wanted uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from kanban.columns c join kanban.boards b on b.id = c.board_id where c.id = wanted and b.user_id = person);
$$;

-- A new board, or new names and order for an old one. A column left out goes, tasks and all.
create function kanban.save_board(board_id uuid, name text, columns jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kanban.take_turn();
  owner uuid;
begin
  if jsonb_typeof(save_board.columns) is distinct from 'array' or jsonb_array_length(save_board.columns) > 12 then
    raise exception 'invalid' using errcode = '22023';
  end if;
  select b.user_id into owner from kanban.boards b where b.id = save_board.board_id;
  if owner <> me then raise exception 'unknown' using errcode = '42501'; end if;
  if owner is null then
    if (select count(*) from kanban.boards b where b.user_id = me) >= 50 then raise exception 'too_many' using errcode = 'P0001'; end if;
    insert into kanban.boards (id, user_id, name, position)
    values (save_board.board_id, me, save_board.name, (select coalesce(max(b.position), 0) + 1 from kanban.boards b where b.user_id = me));
  else
    update kanban.boards b set name = save_board.name where b.id = save_board.board_id;
  end if;

  -- An id that is already a column of some other board is refused, whoever that belongs to.
  if exists (
    select 1 from jsonb_array_elements(save_board.columns) e join kanban.columns c on c.id = (e ->> 'id')::uuid where c.board_id <> save_board.board_id
  ) then
    raise exception 'unknown' using errcode = '42501';
  end if;
  delete from kanban.columns c
  where c.board_id = save_board.board_id and not exists (select 1 from jsonb_array_elements(save_board.columns) e where (e ->> 'id')::uuid = c.id);
  insert into kanban.columns (id, board_id, name, position)
  select (e ->> 'id')::uuid, save_board.board_id, e ->> 'name', place from jsonb_array_elements(save_board.columns) with ordinality as l (e, place)
  on conflict (id) do update set name = excluded.name, position = excluded.position;
end;
$$;

create function kanban.delete_board(board_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kanban.take_turn();
begin
  delete from kanban.boards b where b.id = delete_board.board_id and b.user_id = me;
end;
$$;

-- A new task, or one that changes column, goes to the bottom of its column.
create function kanban.save_task(task_id uuid, column_id uuid, title text, description text, subtasks jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kanban.take_turn();
  was_in uuid;
  bottom integer;
begin
  select t.column_id into was_in from kanban.tasks t where t.id = task_id;
  if not kanban.owns_column(me, save_task.column_id) or (was_in is not null and not kanban.owns_column(me, was_in)) then
    raise exception 'unknown' using errcode = '42501';
  end if;
  select coalesce(max(t.position), 0) + 1 into bottom from kanban.tasks t where t.column_id = save_task.column_id;
  if was_in is null then
    if (select count(*) from kanban.tasks t where t.column_id = save_task.column_id) >= 200 then
      raise exception 'too_many' using errcode = 'P0001';
    end if;
    insert into kanban.tasks (id, column_id, title, description, subtasks, position)
    values (task_id, save_task.column_id, save_task.title, save_task.description, save_task.subtasks, bottom);
  else
    update kanban.tasks t set
      title = save_task.title, description = save_task.description, subtasks = save_task.subtasks, column_id = save_task.column_id,
      position = case when was_in = save_task.column_id then t.position else bottom end
    where t.id = task_id;
  end if;
end;
$$;

-- `place` counts from the top of the column, without the task itself.
create function kanban.move_task(task_id uuid, column_id uuid, place integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kanban.take_turn();
  was_in uuid;
begin
  select t.column_id into was_in from kanban.tasks t where t.id = task_id;
  if was_in is null or not kanban.owns_column(me, was_in) or not kanban.owns_column(me, move_task.column_id) then
    raise exception 'unknown' using errcode = '42501';
  end if;
  update kanban.tasks t set column_id = move_task.column_id, position = greatest(move_task.place, 0) + 1 where t.id = task_id;
  update kanban.tasks t set position = o.position
  from (
    select s.id, case when row_number() over (order by s.position, s.id) <= greatest(move_task.place, 0) then 0 else 1 end
      + row_number() over (order by s.position, s.id) as position
    from kanban.tasks s where s.column_id = move_task.column_id and s.id <> task_id
  ) o
  where t.id = o.id;
end;
$$;

create function kanban.delete_task(task_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := kanban.take_turn();
begin
  delete from kanban.tasks t where t.id = task_id and kanban.owns_column(me, t.column_id);
end;
$$;

revoke execute on all functions in schema kanban from public;
grant execute on function kanban.save_board, kanban.delete_board, kanban.save_task, kanban.move_task, kanban.delete_task to authenticated;
