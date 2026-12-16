begin;
create table public.radar_tasks(id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams on delete cascade, user_id uuid not null default auth.uid() references auth.users on delete cascade, title text not null check(char_length(trim(title)) between 1 and 95), date date not null, done boolean not null default false, created_at timestamptz default now());
alter table public.radar_tasks enable row level security;
revoke all on public.radar_tasks from public,anon,authenticated;
grant select,insert,update(done) on public.radar_tasks to authenticated;
create policy own_tasks on public.radar_tasks for all to authenticated using(user_id=auth.uid() and public.is_team_member(team_id)) with check(user_id=auth.uid() and public.is_team_member(team_id));
commit;