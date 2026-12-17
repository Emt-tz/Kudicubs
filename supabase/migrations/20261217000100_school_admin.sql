-- School portal, round two (Jefferson's answers of 2026-12-16). Builds on 20261216000100_school_portal.sql.
--
--  1. KudiCubs super admin (a staff_users admin) can see and do everything for any school.
--  2. The school's own admin sets up classes, invites teachers and decides which classes each teacher sees
--     (a teacher can be given extra classes when a colleague is away).
--  3. Metric limits and the consent rule are per school / community centre / NGO group, set by KudiCubs admin.
--  4. A learner whose guardian has not answered yet is no longer hidden: whether they show is a per-group setting
--     (default: they show, flagged "awaiting consent"). The school portal never deletes data.
--
-- Clients still cannot write to any school table. Every change goes through the definer functions below, which
-- check auth.uid() on every call.

-- ---------------------------------------------------------------- columns
alter table schools
  add column kind text not null default 'school' check (kind in ('school', 'community_centre', 'ngo', 'other')),
  add column show_unconsented boolean not null default true,
  add column settings jsonb not null default '{}'::jsonb;

-- teacher invited by e-mail before they have ever signed in; claimed on their first visit
create table school_invites (
  school_id uuid not null references schools(id) on delete cascade,
  email text not null check (email = lower(email)),
  display_name text check (display_name is null or char_length(display_name) between 1 and 80),
  role school_role not null,
  class_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (school_id, email)
);
alter table school_invites enable row level security;
revoke all on school_invites from anon, authenticated;
create policy school_invites_read on school_invites for select using (is_school_admin(school_id));
grant select on school_invites to authenticated;

-- ---------------------------------------------------------------- super admin
create or replace function is_platform_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists(select 1 from staff_users where user_id = auth.uid() and role = 'admin') $$;

create or replace function school_role_of(sid uuid) returns school_role
language sql stable security definer set search_path = public as
$$ select case when is_platform_admin() then 'admin'::school_role
               else (select role from school_staff where school_id = sid and user_id = auth.uid()) end $$;

create or replace function is_school_admin(sid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select is_platform_admin()
       or exists(select 1 from school_staff where school_id = sid and user_id = auth.uid() and role = 'admin') $$;

revoke execute on function is_platform_admin from public, anon;
grant execute on function is_platform_admin to authenticated;

-- ---------------------------------------------------------------- settings validation
create or replace function school_settings_valid(s jsonb) returns boolean
language plpgsql immutable as
$$
declare k text; v numeric; lim record;
begin
  if jsonb_typeof(s) <> 'object' then return false; end if;
  for k in select jsonb_object_keys(s) loop
    if jsonb_typeof(s -> k) <> 'number' then return false; end if;
    v := (s ->> k)::numeric;
    select * into lim from (values
      ('active_days', 1, 60), ('inactive_days', 1, 365),
      ('attention_min_participation', 0, 1), ('attention_min_strand_progress', 0, 1), ('attention_max_retry_rate', 0, 1),
      ('attention_min_attempts', 1, 100), ('challenge_min_attempts', 1, 100), ('challenge_min_struggle_rate', 0, 1)
    ) as t(key, lo, hi) where t.key = k;
    if not found or v < lim.lo or v > lim.hi then return false; end if;
  end loop;
  return true;
end $$;

-- ---------------------------------------------------------------- KudiCubs admin: create and configure a school
create or replace function admin_create_school(p_name text, p_region region_code default 'gh', p_kind text default 'school')
returns uuid language plpgsql security definer set search_path = public as
$$
declare sid uuid;
begin
  if not is_platform_admin() then raise exception 'Only KudiCubs admin can set up a school' using errcode = '42501'; end if;
  insert into schools(name, region, kind) values (trim(p_name), p_region, p_kind) returning id into sid;
  return sid;
end $$;

-- p_settings replaces the whole override set; {} means "use the KudiCubs defaults"
create or replace function admin_update_school(p_school uuid, p_name text, p_kind text, p_show_unconsented boolean,
                                                p_settings jsonb, p_confirmed boolean default null)
returns void language plpgsql security definer set search_path = public as
$$
begin
  if not is_platform_admin() then raise exception 'Only KudiCubs admin can change a school''s settings' using errcode = '42501'; end if;
  if not school_settings_valid(p_settings) then raise exception 'Settings out of range' using errcode = '22023'; end if;
  update schools set name = trim(p_name), kind = p_kind, show_unconsented = p_show_unconsented, settings = p_settings,
         details_confirmed_at = case when p_confirmed is true then coalesce(details_confirmed_at, now())
                                     when p_confirmed is false then null else details_confirmed_at end
   where id = p_school;
  if not found then raise exception 'No such school' using errcode = 'P0002'; end if;
end $$;

-- ---------------------------------------------------------------- school admin (or KudiCubs admin): classes and staff
create or replace function school_create_class(p_school uuid, p_name text, p_year_group text default null)
returns uuid language plpgsql security definer set search_path = public as
$$
declare cid uuid;
begin
  if not is_school_admin(p_school) then raise exception 'Not allowed' using errcode = '42501'; end if;
  insert into classes(school_id, name, year_group) values (p_school, trim(p_name), nullif(trim(coalesce(p_year_group, '')), ''))
  returning id into cid;
  return cid;
end $$;

-- replaces the set of classes a teacher can see; every class must belong to the school. Admins always see all classes.
create or replace function school_set_teacher_classes(p_school uuid, p_user uuid, p_class_ids uuid[])
returns void language plpgsql security definer set search_path = public as
$$
begin
  if not is_school_admin(p_school) then raise exception 'Not allowed' using errcode = '42501'; end if;
  if not exists(select 1 from school_staff where school_id = p_school and user_id = p_user and role = 'teacher') then
    raise exception 'Not a teacher of this school' using errcode = 'P0002';
  end if;
  if exists(select 1 from unnest(p_class_ids) c where not exists(select 1 from classes where id = c and school_id = p_school)) then
    raise exception 'Class is not in this school' using errcode = '22023';
  end if;
  delete from class_teachers where school_id = p_school and user_id = p_user;
  insert into class_teachers(class_id, school_id, user_id) select distinct c, p_school, p_user from unnest(p_class_ids) c;
end $$;

-- known user -> added at once; unknown e-mail -> kept as an invite and claimed at their first sign-in
create or replace function school_invite_staff(p_school uuid, p_email text, p_name text, p_role school_role, p_class_ids uuid[] default '{}')
returns text language plpgsql security definer set search_path = public as
$$
declare em text := lower(trim(p_email)); uid uuid;
begin
  if not is_school_admin(p_school) then raise exception 'Not allowed' using errcode = '42501'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid e-mail address' using errcode = '22023'; end if;
  if exists(select 1 from unnest(p_class_ids) c where not exists(select 1 from classes where id = c and school_id = p_school)) then
    raise exception 'Class is not in this school' using errcode = '22023';
  end if;
  select id into uid from auth.users where lower(email) = em;
  if uid is not null then
    insert into school_staff(school_id, user_id, email, display_name, role)
    values (p_school, uid, em, nullif(trim(coalesce(p_name, '')), ''), p_role)
    on conflict (school_id, user_id) do update set role = excluded.role, display_name = coalesce(excluded.display_name, school_staff.display_name);
    if p_role = 'teacher' then
      insert into class_teachers(class_id, school_id, user_id) select distinct c, p_school, uid from unnest(p_class_ids) c
      on conflict do nothing;
    end if;
    return 'added';
  end if;
  insert into school_invites(school_id, email, display_name, role, class_ids)
  values (p_school, em, nullif(trim(coalesce(p_name, '')), ''), p_role, p_class_ids)
  on conflict (school_id, email) do update set role = excluded.role, display_name = excluded.display_name, class_ids = excluded.class_ids;
  return 'invited';
end $$;

-- called by the portal on every session lookup: turns invites for the caller's own e-mail into staff rows
create or replace function school_claim_invites() returns int
language plpgsql security definer set search_path = public as
$$
declare em text; n int := 0; i record;
begin
  if auth.uid() is null then return 0; end if;
  select lower(email) into em from auth.users where id = auth.uid();
  if em is null then return 0; end if;
  for i in select * from school_invites where school_invites.email = em loop
    insert into school_staff(school_id, user_id, email, display_name, role)
    values (i.school_id, auth.uid(), em, i.display_name, i.role) on conflict do nothing;
    if i.role = 'teacher' then
      insert into class_teachers(class_id, school_id, user_id)
      select c, i.school_id, auth.uid() from unnest(i.class_ids) c where exists(select 1 from classes where id = c and school_id = i.school_id)
      on conflict do nothing;
    end if;
    delete from school_invites where school_id = i.school_id and school_invites.email = em;
    n := n + 1;
  end loop;
  return n;
end $$;

-- removes a person's access only. Their name stays on past reports; no learner data is touched.
create or replace function school_remove_staff(p_school uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as
$$
begin
  if not is_school_admin(p_school) then raise exception 'Not allowed' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'You cannot remove your own access' using errcode = '22023'; end if;
  delete from school_staff where school_id = p_school and user_id = p_user;
end $$;

create or replace function school_cancel_invite(p_school uuid, p_email text)
returns void language plpgsql security definer set search_path = public as
$$
begin
  if not is_school_admin(p_school) then raise exception 'Not allowed' using errcode = '42501'; end if;
  delete from school_invites where school_id = p_school and email = lower(trim(p_email));
end $$;

-- the school records that a guardian agreed to share progress with it
create or replace function school_record_consent(p_school uuid, p_child uuid)
returns void language plpgsql security definer set search_path = public as
$$
begin
  if not is_school_admin(p_school) then raise exception 'Not allowed' using errcode = '42501'; end if;
  update class_learners cl set guardian_consent_at = coalesce(cl.guardian_consent_at, now())
   from classes c where c.id = cl.class_id and c.school_id = p_school and cl.child_id = p_child;
end $$;

revoke execute on function admin_create_school, admin_update_school, school_create_class, school_set_teacher_classes,
  school_invite_staff, school_claim_invites, school_remove_staff, school_cancel_invite, school_record_consent from public, anon;
grant execute on function admin_create_school, admin_update_school, school_create_class, school_set_teacher_classes,
  school_invite_staff, school_claim_invites, school_remove_staff, school_cancel_invite, school_record_consent to authenticated;

-- ---------------------------------------------------------------- consent no longer hides a learner (unless the group says so)
-- consented  = counted in lists and figures (consent recorded, or the group shows learners awaiting consent)
-- has_consent = the guardian's consent is actually on record
drop function school_learner_roster(uuid, uuid, int);
drop function school_scope(uuid, uuid);

create function school_scope(p_school uuid, p_class uuid default null)
returns table (class_id uuid, class_name text, year_group text, child_id uuid, enrolled_at timestamptz,
               has_consent boolean, consented boolean, nickname text, age_band age_band)
language sql stable security definer set search_path = public as
$$ select c.id, c.name, c.year_group, cl.child_id, cl.enrolled_at,
          cl.guardian_consent_at is not null,
          (cl.guardian_consent_at is not null or sch.show_unconsented),
          case when cl.guardian_consent_at is not null or sch.show_unconsented then p.nickname end,
          case when cl.guardian_consent_at is not null or sch.show_unconsented then p.age_band end
   from school_visible_classes(p_school) c
   join schools sch on sch.id = c.school_id
   join class_learners cl on cl.class_id = c.id
   join child_profiles p on p.id = cl.child_id and p.deleted_at is null
   where p_class is null or c.id = p_class $$;

create function school_learner_roster(p_school uuid, p_class uuid default null, p_active_days int default 7)
returns table (child_id uuid, nickname text, age_band age_band, class_id uuid, class_name text, enrolled_at timestamptz,
               consented boolean, has_consent boolean, last_active timestamptz, attempts int, missions_started int,
               missions_completed int, retries int, active boolean)
language sql stable security definer set search_path = public as
$$ select s.child_id, s.nickname, s.age_band, s.class_id, s.class_name, s.enrolled_at, s.consented, s.has_consent,
          max(a.started_at),
          count(a.id)::int,
          count(distinct a.mission_id)::int,
          (count(distinct a.mission_id) filter (where a.outcome in ('success', 'gentle')))::int,
          (count(a.id) filter (where a.outcome = 'retry'))::int,
          coalesce(bool_or(a.started_at >= now() - make_interval(days => greatest(p_active_days, 1))), false)
   from school_scope(p_school, p_class) s
   left join mission_attempts a on a.child_id = s.child_id and s.consented
   group by s.child_id, s.nickname, s.age_band, s.class_id, s.class_name, s.enrolled_at, s.consented, s.has_consent $$;

revoke execute on function school_scope from public, anon, authenticated;
revoke execute on function school_learner_roster from public, anon;
grant execute on function school_learner_roster to authenticated;
