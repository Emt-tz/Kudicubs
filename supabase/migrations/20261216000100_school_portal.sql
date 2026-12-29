-- KudiCubs School portal (spec 006). Additive only: no existing table, policy or function is changed.
--
-- Model: a school has staff (admin | teacher), classes, teacher assignments and enrolled learners.
-- A learner is an existing child_profiles row; the school never gets the family, e-mail, region or avatar.
--
-- Access rules
--   * school admin  -> every class of their school
--   * teacher       -> only the classes they are assigned to
--   * parent        -> unchanged: still only their own children (no policy below mentions parents)
--   * learner       -> has no sign-in at all (children are profiles), so no school access exists
--   * clients cannot write to any school table; schools are set up by KudiCubs (service role / seed)
--
-- Child data crosses into the school portal ONLY through the read-only school_* functions below. They are
-- SECURITY DEFINER (staff have no policy on child_profiles / mission_attempts, on purpose: a policy would
-- expose parent_id, region and avatar), they return nickname + ID + activity counts only, they re-check the
-- caller with auth.uid() on every call, and a learner without recorded guardian consent is masked and
-- excluded from every aggregate.

create type school_role as enum ('admin', 'teacher');

create table schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  region region_code not null default 'gh',
  details_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table school_staff (
  school_id uuid not null references schools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  display_name text check (display_name is null or char_length(display_name) between 1 and 80),
  role school_role not null,
  created_at timestamptz not null default now(),
  primary key (school_id, user_id)
);
create index on school_staff(user_id);

create table classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  year_group text check (year_group is null or char_length(year_group) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (school_id, name),
  unique (id, school_id)
);

-- a teacher can only be assigned to a class of a school they belong to
create table class_teachers (
  class_id uuid not null,
  school_id uuid not null,
  user_id uuid not null,
  primary key (class_id, user_id),
  foreign key (class_id, school_id) references classes(id, school_id) on delete cascade,
  foreign key (school_id, user_id) references school_staff(school_id, user_id) on delete cascade
);
create index on class_teachers(user_id);

-- one class per learner; a transfer is delete + insert.
-- guardian_consent_at is when the school recorded the parent/guardian's consent to share progress with it.
create table class_learners (
  class_id uuid not null references classes(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade unique,
  enrolled_at timestamptz not null default now(),
  guardian_consent_at timestamptz,
  primary key (class_id, child_id)
);

-- ---------------------------------------------------------------- access helpers (definer, read-only)
create or replace function school_role_of(sid uuid) returns school_role
language sql stable security definer set search_path = public as
$$ select role from school_staff where school_id = sid and user_id = auth.uid() $$;

create or replace function is_school_admin(sid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists(select 1 from school_staff where school_id = sid and user_id = auth.uid() and role = 'admin') $$;

create or replace function class_school_id(cid uuid) returns uuid
language sql stable security definer set search_path = public as
$$ select school_id from classes where id = cid $$;

-- admin of the class's school, or a teacher assigned to the class
create or replace function can_see_class(cid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists(
     select 1 from classes c
     where c.id = cid
       and (is_school_admin(c.school_id)
            or exists(select 1 from class_teachers t where t.class_id = c.id and t.user_id = auth.uid()))) $$;

-- ---------------------------------------------------------------- row-level security
alter table schools enable row level security;
alter table school_staff enable row level security;
alter table classes enable row level security;
alter table class_teachers enable row level security;
alter table class_learners enable row level security;

create policy schools_members on schools for select using (school_role_of(id) is not null);
create policy school_staff_read on school_staff for select using (user_id = auth.uid() or is_school_admin(school_id));
create policy classes_read on classes for select using (can_see_class(id));
create policy class_teachers_read on class_teachers for select using (user_id = auth.uid() or is_school_admin(school_id));
create policy class_learners_read on class_learners for select using (can_see_class(class_id));

-- Supabase grants new tables to anon/authenticated by default: take that back, then grant read to signed-in users.
revoke all on schools, school_staff, classes, class_teachers, class_learners from anon, authenticated;
grant select on schools, school_staff, classes, class_teachers, class_learners to authenticated;
revoke execute on function school_role_of, is_school_admin, class_school_id, can_see_class from public, anon;
grant execute on function school_role_of, is_school_admin, class_school_id, can_see_class to authenticated;

-- ---------------------------------------------------------------- read-only aggregates
-- "Completed" = success or gentle (ages 4-6 never see a failure screen, so a gentle result still finishes a mission).

-- classes the caller may see in one school
create or replace function school_visible_classes(p_school uuid) returns setof classes
language sql stable security definer set search_path = public as
$$ select c.* from classes c where c.school_id = p_school and can_see_class(c.id) $$;

-- enrolled learners of the visible classes. Nickname and age band are masked until consent is recorded.
create or replace function school_scope(p_school uuid, p_class uuid default null)
returns table (class_id uuid, class_name text, year_group text, child_id uuid, enrolled_at timestamptz,
               consented boolean, nickname text, age_band age_band)
language sql stable security definer set search_path = public as
$$ select c.id, c.name, c.year_group, cl.child_id, cl.enrolled_at,
          cl.guardian_consent_at is not null,
          case when cl.guardian_consent_at is not null then p.nickname end,
          case when cl.guardian_consent_at is not null then p.age_band end
   from school_visible_classes(p_school) c
   join class_learners cl on cl.class_id = c.id
   join child_profiles p on p.id = cl.child_id and p.deleted_at is null
   where p_class is null or c.id = p_class $$;

create or replace function school_learner_roster(p_school uuid, p_class uuid default null, p_active_days int default 7)
returns table (child_id uuid, nickname text, age_band age_band, class_id uuid, class_name text, enrolled_at timestamptz,
               consented boolean, last_active timestamptz, attempts int, missions_started int, missions_completed int,
               retries int, active boolean)
language sql stable security definer set search_path = public as
$$ select s.child_id, s.nickname, s.age_band, s.class_id, s.class_name, s.enrolled_at, s.consented,
          max(a.started_at),
          count(a.id)::int,
          count(distinct a.mission_id)::int,
          (count(distinct a.mission_id) filter (where a.outcome in ('success', 'gentle')))::int,
          (count(a.id) filter (where a.outcome = 'retry'))::int,
          coalesce(bool_or(a.started_at >= now() - make_interval(days => greatest(p_active_days, 1))), false)
   from school_scope(p_school, p_class) s
   left join mission_attempts a on a.child_id = s.child_id and s.consented
   group by s.child_id, s.nickname, s.age_band, s.class_id, s.class_name, s.enrolled_at, s.consented $$;

create or replace function school_class_summary(p_school uuid, p_active_days int default 7)
returns table (class_id uuid, class_name text, year_group text, enrolled int, learners int, active_learners int,
               missions_completed int, attempts int, retries int, last_active timestamptz, teacher_names text)
language sql stable security definer set search_path = public as
$$ select c.id, c.name, c.year_group,
          count(r.child_id)::int,
          (count(r.child_id) filter (where r.consented))::int,
          (count(r.child_id) filter (where r.active))::int,
          coalesce(sum(r.missions_completed), 0)::int,
          coalesce(sum(r.attempts), 0)::int,
          coalesce(sum(r.retries), 0)::int,
          max(r.last_active),
          (select string_agg(coalesce(st.display_name, st.email), ', ' order by coalesce(st.display_name, st.email))
             from class_teachers t join school_staff st on st.school_id = t.school_id and st.user_id = t.user_id
            where t.class_id = c.id)
   from school_visible_classes(p_school) c
   left join school_learner_roster(p_school, null, p_active_days) r on r.class_id = c.id
   group by c.id, c.name, c.year_group $$;

-- per class and mission: the raw counts the portal rolls up into strands and challenge points
create or replace function school_activity(p_school uuid, p_class uuid default null)
returns table (class_id uuid, mission_id text, learners_started int, learners_completed int, attempts int,
               completions int, retries int, left_early int, last_started timestamptz)
language sql stable security definer set search_path = public as
$$ select s.class_id, a.mission_id,
          count(distinct s.child_id)::int,
          (count(distinct s.child_id) filter (where a.outcome in ('success', 'gentle')))::int,
          count(a.id)::int,
          (count(a.id) filter (where a.outcome in ('success', 'gentle')))::int,
          (count(a.id) filter (where a.outcome = 'retry'))::int,
          (count(a.id) filter (where a.outcome = 'left'))::int,
          max(a.started_at)
   from school_scope(p_school, p_class) s
   join mission_attempts a on a.child_id = s.child_id and s.consented
   group by s.class_id, a.mission_id $$;

-- weekly activity, oldest week first; the last row is the current week (weeks start on Monday)
create or replace function school_weekly(p_school uuid, p_class uuid default null, p_weeks int default 8)
returns table (week_start date, active_learners int, attempts int, completions int, retries int)
language sql stable security definer set search_path = public as
$$ with w as (
     select (date_trunc('week', now()) - make_interval(weeks => g))::date as ws
     from generate_series(0, least(greatest(p_weeks, 1), 52) - 1) g),
   s as (select * from school_scope(p_school, p_class) where consented)
   select w.ws,
          (count(distinct a.child_id))::int,
          (count(a.id))::int,
          (count(a.id) filter (where a.outcome in ('success', 'gentle')))::int,
          (count(a.id) filter (where a.outcome = 'retry'))::int
   from w
   left join s on true
   left join mission_attempts a on a.child_id = s.child_id and a.started_at >= w.ws and a.started_at < w.ws + 7
   group by w.ws
   order by w.ws $$;

-- one learner's attempts (newest first, at most 500) for the learner-progress report
create or replace function school_learner_attempts(p_school uuid, p_child uuid)
returns table (mission_id text, outcome text, started_at timestamptz, finished_at timestamptz)
language sql stable security definer set search_path = public as
$$ select a.mission_id, a.outcome, a.started_at, a.finished_at
   from school_scope(p_school, null) s
   join mission_attempts a on a.child_id = s.child_id
   where s.child_id = p_child and s.consented
   order by a.started_at desc limit 500 $$;

-- internal helpers stay private; the public aggregates are callable by signed-in users only (and check auth.uid() inside)
revoke execute on function school_visible_classes, school_scope from public, anon, authenticated;
revoke execute on function school_learner_roster, school_class_summary, school_activity, school_weekly, school_learner_attempts from public, anon;
grant execute on function school_learner_roster, school_class_summary, school_activity, school_weekly, school_learner_attempts to authenticated;
