-- Run the entire transaction in Supabase SQL Editor on a seeded project.
begin;
select set_config('request.jwt.claim.sub',(select m.user_id::text from public.team_members m join public.teams t on t.id=m.team_id where t.is_demo and m.role='lead' limit 1),true);
set local role authenticated;
select set_config('test.team',(public.create_team('Radar QA')).id::text,true);
reset role;
insert into public.team_members(team_id,user_id,role)
select current_setting('test.team')::uuid,m.user_id,'member'
from public.team_members m join public.teams t on t.id=m.team_id
where t.is_demo and m.role='member' limit 3;
insert into public.checkins(team_id,user_id,week_start,fatigue,stress,overtime_hours)
select team_id,user_id,public.current_week_start()-7*g,6,5,2
from (select *,row_number() over(order by user_id) n from public.team_members
where team_id=current_setting('test.team')::uuid and role='member') s
cross join generate_series(0,1) g where n<=2+g;
set local role authenticated;
select respondents, is_visible, avg_fatigue,
(select count(*) from public.checkins where team_id=current_setting('test.team')::uuid) as personal_rows
from public.team_radar(current_setting('test.team')::uuid,2);
rollback;
