-- 002: независимая от расположения pgcrypto генерация приглашений.
create or replace function public.create_team(p_name text)
returns public.teams language plpgsql security definer set search_path = '' as $$
declare t public.teams;
begin
  if auth.uid() is null then raise exception 'Нужно войти' using errcode = '42501'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Название слишком короткое'; end if;
  insert into public.teams (name, invite_code, created_by)
  values (trim(p_name), upper(left(replace(pg_catalog.gen_random_uuid()::text,'-',''),12)), auth.uid())
  returning * into t;
  insert into public.team_members (team_id, user_id, role) values (t.id, auth.uid(), 'lead');
  return t;
end $$;
