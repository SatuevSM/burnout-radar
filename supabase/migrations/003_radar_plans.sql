begin;
create table if not exists public.radar_plans (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id) on delete cascade,
 metric text not null check(metric in ('avg_fatigue','avg_stress','avg_overtime')),
 baseline date not null, due date not null check(due>baseline), measure int not null check(measure between 0 and 2),
 owner_role text not null check(owner_role in ('lead','team')),
 target numeric not null check(target>=0), stage text not null default 'active' check(stage in ('active','done','revise')),
 created_at timestamptz not null default now(), reviewed date, closed_at timestamptz
);
create unique index if not exists radar_one_open on public.radar_plans(team_id,metric) where stage='active';
alter table public.radar_plans enable row level security;
revoke all on public.radar_plans from public, anon, authenticated;
grant select on public.radar_plans to authenticated;
create policy plans_members on public.radar_plans for select to authenticated using(public.is_team_member(team_id));
create or replace function public.plan_start(p_team uuid,p_metric text,p_measure int,p_role text,p_delay int,p_drop int)
returns public.radar_plans language plpgsql security definer set search_path='' as $plan$
declare w record; item public.radar_plans; current_monday date:=public.current_week_start(); initial numeric;
begin
 if not public.is_team_lead(p_team) then raise exception 'Только руководитель может создать план'; end if;
 if p_delay not in (1,2,3,4) or p_drop not in (1,2,3) or p_metric not in ('avg_fatigue','avg_stress','avg_overtime') then raise exception 'Проверьте параметры'; end if;
 select * into w from public.team_radar(p_team,8) where is_visible and week_start<current_monday order by week_start desc limit 1;
 if not found then raise exception 'Нужна завершённая неделя с тремя ответами'; end if;
 initial:=(to_jsonb(w)->>p_metric)::numeric;
 if initial-p_drop < (case when p_metric='avg_overtime' then 0 else 1 end) then raise exception 'Цель ниже минимума'; end if;
 insert into public.radar_plans(team_id,metric,baseline,due,measure,owner_role,target) values(p_team,p_metric,w.week_start,current_monday+7*(p_delay-1),p_measure,p_role,initial-p_drop) returning * into item;
 return item;
end $plan$;
create or replace function public.plan_finish(p_id uuid,p_week date)
returns public.radar_plans language plpgsql security definer set search_path='' as $plan$
declare item public.radar_plans; actual numeric;
begin
 select * into item from public.radar_plans where id=p_id and stage='active' for update;
 if not found or not public.is_team_lead(item.team_id) then raise exception 'План недоступен'; end if;
 if p_week<item.due or p_week>=public.current_week_start() then raise exception 'Дождитесь окончания контрольной недели'; end if;
 select (to_jsonb(r)->>item.metric)::numeric into actual from public.team_radar(item.team_id,26) r where r.is_visible and r.week_start=p_week;
 if actual is null then raise exception 'Недостаточно ответов'; end if;
 update public.radar_plans set stage=case when actual<=target then 'done' else 'revise' end,reviewed=p_week,closed_at=now() where id=p_id returning * into item;
 return item;
end $plan$;
revoke execute on function public.plan_start(uuid,text,int,text,int,int),public.plan_finish(uuid,date) from public,anon;
grant execute on function public.plan_start(uuid,text,int,text,int,int),public.plan_finish(uuid,date) to authenticated;
commit;
