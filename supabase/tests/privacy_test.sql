-- Тест приватности. Запуск на локальном Postgres с заглушкой auth (см. README):
-- имитирует трёх пользователей и проверяет, что руководитель не видит чужие ответы,
-- а значения появляются только с третьим ответом.
-- Заглушка схемы auth (Supabase создаёт её сам):
-- create role anon nologin; create role authenticated nologin;
-- create schema auth;
-- create table auth.users (instance_id uuid, id uuid primary key, aud text, role text, email text, encrypted_password text,
--  raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz, updated_at timestamptz,
--  confirmation_token text, recovery_token text, email_change_token_new text, email_change text);
-- create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true),'')::uuid $$;
-- grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
-- grant usage on schema public to anon, authenticated;
-- two real users
insert into auth.users(id,email,raw_user_meta_data) values
 ('a0000000-0000-4000-8000-000000000001','lead@x.ru','{"display_name":"Лид"}'),
 ('a0000000-0000-4000-8000-000000000002','m1@x.ru','{"display_name":"Иван"}'),
 ('a0000000-0000-4000-8000-000000000003','m2@x.ru','{}'),
 ('a0000000-0000-4000-8000-000000000004','m3@x.ru','{}');
select id, display_name from profiles where id::text like 'a%';
set role authenticated;
set request.jwt.sub = 'a0000000-0000-4000-8000-000000000001';
select name, invite_code from create_team('Моя команда') \gset
\echo code :invite_code
select name, role, member_count, invite_code is not null as sees_code from my_teams();
select submit_checkin((select id from teams where invite_code=:'invite_code'), 9, 9, 15) is not null as lead_checked;
set request.jwt.sub = 'a0000000-0000-4000-8000-000000000002';
select name from join_team(lower(:'invite_code'));
select submit_checkin((select id from teams where name='Моя команда'), 4, 5, 2) is not null;
\echo --- radar with 2 answers (expect hidden)
select week_start, respondents, is_visible, avg_fatigue, burnout_index from team_radar((select id from teams where name='Моя команда'),2);
set request.jwt.sub = 'a0000000-0000-4000-8000-000000000003';
select name from join_team(:'invite_code');
select submit_checkin((select id from teams where name='Моя команда'), 6, 6, 5) is not null;
\echo --- radar with 3 answers (expect visible)
select week_start, respondents, is_visible, avg_fatigue, avg_stress, avg_overtime, burnout_index, red_zone_share from team_radar((select id from teams where name='Моя команда'),1);
\echo --- lead reads checkins table directly (expect only own 1 row)
set request.jwt.sub = 'a0000000-0000-4000-8000-000000000001';
select count(*) as visible_rows, bool_and(user_id = auth.uid()) as only_own from checkins;
select * from team_roster((select id from teams where name='Моя команда'));
\echo --- member tries roster (expect error)
set request.jwt.sub = 'a0000000-0000-4000-8000-000000000002';
do $$ begin perform * from team_roster((select id from teams where name='Моя команда')); raise notice 'LEAK'; exception when others then raise notice 'blocked: %', sqlerrm; end $$;
\echo --- outsider
set request.jwt.sub = 'a0000000-0000-4000-8000-000000000004';
select count(*) as teams_seen from teams;
do $$ begin perform * from team_radar('d0000000-0000-4000-8000-0000000000aa'); raise notice 'LEAK'; exception when others then raise notice 'blocked: %', sqlerrm; end $$;
do $$ begin perform submit_checkin('d0000000-0000-4000-8000-0000000000aa',5,5,5); raise notice 'LEAK'; exception when others then raise notice 'blocked: %', sqlerrm; end $$;
do $$ begin insert into checkins(team_id,user_id,week_start,fatigue,stress,overtime_hours) values ('d0000000-0000-4000-8000-0000000000aa', auth.uid(), current_date,1,1,1); raise notice 'LEAK'; exception when others then raise notice 'blocked: %', sqlerrm; end $$;
\echo --- demo team
select name from join_team('demo42');
select week_start, respondents, is_visible, burnout_index, red_zone_share from team_radar('d0000000-0000-4000-8000-0000000000aa', 8);
select submit_checkin('d0000000-0000-4000-8000-0000000000aa',6,7,4) is not null;
select respondents, is_visible, burnout_index from team_radar('d0000000-0000-4000-8000-0000000000aa', 1);
\echo --- anon
reset role; set role anon;
do $$ begin perform count(*) from checkins; raise notice 'LEAK'; exception when others then raise notice 'blocked: %', sqlerrm; end $$;
do $$ begin perform * from team_radar('d0000000-0000-4000-8000-0000000000aa'); raise notice 'LEAK'; exception when others then raise notice 'blocked: %', sqlerrm; end $$;
