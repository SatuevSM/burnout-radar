-- =====================================================================
-- Демо-команда «Команда Альфа» с историей за 8 недель.
-- Код для вступления: DEMO42. Любой пользователь может вступить и увидеть
-- радар. В текущей неделе 2 ответа — данные скрыты, пока не ответит третий.
-- Выполнять один раз после 001_init.sql.
-- =====================================================================

do $$
declare
  demo_users uuid[] := array[
    'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002',
    'd0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000004',
    'd0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000006'
  ]::uuid[];
  names text[] := array['Амина (демо)', 'Ислам (демо)', 'Мадина (демо)', 'Руслан (демо)', 'Хеда (демо)', 'Тимур (демо)'];
  team_id uuid := 'd0000000-0000-4000-8000-0000000000aa';
  i int; w int; ws date; f int; s int; o int;
begin
  -- Служебные демо-пользователи (входить под ними нельзя: пароль не задан)
  for i in 1..6 loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', demo_users[i], 'authenticated', 'authenticated',
      'demo' || i || '@burnout-radar.demo', '',
      '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', names[i]),
      now(), now(), '', '', '', '')
    on conflict (id) do nothing;
  end loop;

  insert into public.teams (id, name, invite_code, created_by, is_demo)
  values (team_id, 'Команда Альфа · демо', 'DEMO42', demo_users[1], true)
  on conflict (id) do nothing;

  for i in 1..6 loop
    insert into public.team_members (team_id, user_id, role)
    values (team_id, demo_users[i], case when i = 1 then 'lead' else 'member' end)
    on conflict do nothing;
  end loop;

  -- История: команда постепенно «нагревается» к дедлайну
  for w in 1..7 loop
    ws := public.current_week_start() - (w * 7);
    for i in 1..6 loop
      -- в одну из недель ответили только двое — она останется «в тумане»
      continue when w = 5 and i > 2;
      continue when w in (2, 6) and i = 6;
      f := least(10, greatest(1, 3 + (7 - w) + (i % 3) - 1));
      s := least(10, greatest(1, 2 + (7 - w) + ((i + 1) % 3) - 1));
      o := greatest(0, (7 - w) * 2 + (i % 2) * 3 - 2);
      insert into public.checkins (team_id, user_id, week_start, fatigue, stress, overtime_hours)
      values (team_id, demo_users[i], ws, f, s, o)
      on conflict do nothing;
    end loop;
  end loop;

  -- Текущая неделя: пока только 2 ответа
  ws := public.current_week_start();
  insert into public.checkins (team_id, user_id, week_start, fatigue, stress, overtime_hours)
  values (team_id, demo_users[2], ws, 8, 7, 9), (team_id, demo_users[3], ws, 7, 8, 6)
  on conflict do nothing;
end $$;
