-- =====================================================================
-- Burnout Radar — схема базы данных
-- Главная идея: руководитель физически не может прочитать чужой ответ.
-- Таблица checkins закрыта правилами RLS: каждый видит только свои строки.
-- Командная статистика выдаётся только функцией team_radar(), которая
-- возвращает средние значения, если за неделю ответили минимум K = 3 человека.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Таблицы ----------

create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  created_at   timestamptz not null default now()
);

create table if not exists public.teams (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 60),
  invite_code text not null unique,
  created_by  uuid not null references auth.users(id) on delete cascade,
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id   uuid not null references public.teams(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  role      text not null check (role in ('lead', 'member')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create table if not exists public.checkins (
  id             bigint generated always as identity primary key,
  team_id        uuid not null references public.teams(id) on delete cascade,
  user_id        uuid not null references auth.users(id) on delete cascade,
  week_start     date not null,
  fatigue        smallint not null check (fatigue between 1 and 10),
  stress         smallint not null check (stress between 1 and 10),
  overtime_hours smallint not null check (overtime_hours between 0 and 60),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (team_id, user_id, week_start)
);

create index if not exists checkins_team_week_idx on public.checkins (team_id, week_start);
create index if not exists team_members_user_idx on public.team_members (user_id);

-- ---------- Вспомогательные функции ----------

-- Понедельник текущей недели по московскому времени
create or replace function public.current_week_start()
returns date language sql stable as $$
  select date_trunc('week', now() at time zone 'Europe/Moscow')::date;
$$;

-- Индекс выгорания 0..100: усталость 40%, стресс 40%, переработки 20% (до 20 ч)
create or replace function public.burnout_index(f numeric, s numeric, o numeric)
returns int language sql immutable as $$
  select round(((f - 1) / 9.0) * 40 + ((s - 1) / 9.0) * 40 + (least(o, 20) / 20.0) * 20)::int;
$$;

create or replace function public.is_team_member(p_team uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = p_team and user_id = auth.uid());
$$;

create or replace function public.is_team_lead(p_team uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = p_team and user_id = auth.uid() and role = 'lead');
$$;

-- Профиль создаётся автоматически при регистрации
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1), 'Участник'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------

alter table public.profiles     enable row level security;
alter table public.teams        enable row level security;
alter table public.team_members enable row level security;
alter table public.checkins     enable row level security;

-- Профили: свой профиль и имена коллег по командам
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1 from public.team_members a
      join public.team_members b on a.team_id = b.team_id
      where a.user_id = auth.uid() and b.user_id = profiles.id
    )
  );

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Команды и составы: только для участников. Создание и вступление — через функции.
drop policy if exists teams_select on public.teams;
create policy teams_select on public.teams for select to authenticated
  using (public.is_team_member(id));

drop policy if exists members_select on public.team_members;
create policy members_select on public.team_members for select to authenticated
  using (public.is_team_member(team_id));

drop policy if exists members_leave on public.team_members;
create policy members_leave on public.team_members for delete to authenticated
  using (user_id = auth.uid() and role = 'member');

-- Ответы: ТОЛЬКО свои. Руководитель тоже видит только свои строки.
drop policy if exists checkins_select_own on public.checkins;
create policy checkins_select_own on public.checkins for select to authenticated
  using (user_id = auth.uid());

drop policy if exists checkins_delete_own on public.checkins;
create policy checkins_delete_own on public.checkins for delete to authenticated
  using (user_id = auth.uid());

-- Явные права (принцип минимальных привилегий). Анонимным посетителям доступ не нужен.
-- Вошедшим — только чтение (строки дополнительно фильтрует RLS) и узкие операции.
-- Вставка и изменение ответов — только через функции ниже.
revoke all on public.profiles, public.teams, public.team_members, public.checkins from anon, authenticated;
grant select, update (display_name) on public.profiles to authenticated;
grant select on public.teams to authenticated;
grant select, delete on public.team_members to authenticated;
grant select, delete on public.checkins to authenticated;

-- ---------- Функции бэкенда (RPC) ----------

-- Создать команду: создатель становится руководителем
create or replace function public.create_team(p_name text)
returns public.teams language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  if auth.uid() is null then raise exception 'Нужно войти' using errcode = '42501'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Название слишком короткое'; end if;

  insert into teams (name, invite_code, created_by)
  values (trim(p_name), upper(encode(gen_random_bytes(3), 'hex')), auth.uid())
  returning * into t;

  insert into team_members (team_id, user_id, role) values (t.id, auth.uid(), 'lead');
  return t;
end $$;

-- Вступить в команду по коду
create or replace function public.join_team(p_code text)
returns public.teams language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  if auth.uid() is null then raise exception 'Нужно войти' using errcode = '42501'; end if;
  select * into t from teams where invite_code = upper(trim(p_code));
  if not found then raise exception 'Команда с таким кодом не найдена'; end if;

  insert into team_members (team_id, user_id, role) values (t.id, auth.uid(), 'member')
  on conflict (team_id, user_id) do nothing;
  return t;
end $$;

-- Мои команды с ролью и числом участников
create or replace function public.my_teams()
returns table (id uuid, name text, role text, is_demo boolean, member_count int, invite_code text)
language sql stable security definer set search_path = public as $$
  select t.id, t.name, m.role, t.is_demo,
         (select count(*)::int from team_members x where x.team_id = t.id),
         case when m.role = 'lead' or t.is_demo then t.invite_code end
  from team_members m join teams t on t.id = m.team_id
  where m.user_id = auth.uid()
  order by t.is_demo, m.joined_at;
$$;

-- Отправить или обновить ответ за текущую неделю.
-- Неделю считает сервер, а не браузер, поэтому подделать дату нельзя.
create or replace function public.submit_checkin(p_team uuid, p_fatigue int, p_stress int, p_overtime int)
returns public.checkins language plpgsql security definer set search_path = public as $$
declare c checkins;
begin
  if auth.uid() is null then raise exception 'Нужно войти' using errcode = '42501'; end if;
  if not is_team_member(p_team) then raise exception 'Вы не состоите в этой команде' using errcode = '42501'; end if;

  insert into checkins (team_id, user_id, week_start, fatigue, stress, overtime_hours)
  values (p_team, auth.uid(), current_week_start(), p_fatigue, p_stress, p_overtime)
  on conflict (team_id, user_id, week_start) do update
    set fatigue = excluded.fatigue,
        stress = excluded.stress,
        overtime_hours = excluded.overtime_hours,
        updated_at = now()
  returning * into c;
  return c;
end $$;

-- Командный радар: агрегаты по неделям с порогом k-анонимности.
-- Если за неделю меньше K ответов, значения не возвращаются вовсе (NULL),
-- известно только число ответивших. Средние округляются до 0,5.
create or replace function public.team_radar(p_team uuid, p_weeks int default 8)
returns table (
  week_start     date,
  respondents    int,
  is_visible     boolean,
  avg_fatigue    numeric,
  avg_stress     numeric,
  avg_overtime   numeric,
  burnout_index  int,
  red_zone_share int
)
language plpgsql stable security definer set search_path = public as $$
declare k constant int := 3;
begin
  if not is_team_member(p_team) then raise exception 'Нет доступа к команде' using errcode = '42501'; end if;

  return query
  with weeks as (
    select (current_week_start() - (g * 7))::date as ws
    from generate_series(0, least(greatest(coalesce(p_weeks, 8), 1), 26) - 1) as g
  ),
  agg as (
    select c.week_start as ws,
           count(*)::int as n,
           avg(c.fatigue) as f,
           avg(c.stress) as s,
           avg(c.overtime_hours) as o,
           count(*) filter (where c.fatigue >= 8 or c.stress >= 8)::int as red
    from checkins c
    where c.team_id = p_team
    group by c.week_start
  )
  select w.ws,
         coalesce(a.n, 0),
         coalesce(a.n, 0) >= k,
         case when a.n >= k then round(a.f * 2) / 2 end,
         case when a.n >= k then round(a.s * 2) / 2 end,
         case when a.n >= k then round(a.o * 2) / 2 end,
         case when a.n >= k then burnout_index(a.f, a.s, a.o) end,
         case when a.n >= k then round(100.0 * a.red / a.n)::int end
  from weeks w left join agg a on a.ws = w.ws
  order by w.ws;
end $$;

-- Состав команды (имена) — только руководителю. Кто ответил, не раскрывается.
create or replace function public.team_roster(p_team uuid)
returns table (display_name text, role text, joined_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_team_lead(p_team) then raise exception 'Только для руководителя' using errcode = '42501'; end if;
  return query
    select p.display_name, m.role, m.joined_at
    from team_members m join profiles p on p.id = m.user_id
    where m.team_id = p_team
    order by m.role, m.joined_at;
end $$;

-- Права на функции: только для вошедших пользователей
revoke execute on function public.create_team(text), public.join_team(text), public.my_teams(),
  public.submit_checkin(uuid, int, int, int), public.team_radar(uuid, int), public.team_roster(uuid),
  public.is_team_member(uuid), public.is_team_lead(uuid) from public, anon;
grant execute on function public.create_team(text), public.join_team(text), public.my_teams(),
  public.submit_checkin(uuid, int, int, int), public.team_radar(uuid, int), public.team_roster(uuid),
  public.is_team_member(uuid), public.is_team_lead(uuid) to authenticated;
