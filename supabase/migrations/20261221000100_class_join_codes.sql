-- Enrolment without the school ever searching families: every class has a join code. A parent types it in their
-- dashboard, sees which school and class it is, and agrees to share their child's learning with it. That agreement
-- is the guardian consent record. Additive: existing classes get a code too.

create or replace function new_class_code() returns text language sql volatile as
$$ select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)) $$;

alter table classes add column join_code text not null default new_class_code();
alter table classes add constraint classes_join_code_key unique (join_code);

create or replace function clean_class_code(p_code text) returns text language sql immutable as
$$ select upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g')) $$;

-- which school and class a code belongs to, so the parent can check before agreeing
create or replace function parent_lookup_class(p_code text)
returns table (school_name text, class_name text)
language sql stable security definer set search_path = public as
$$ select s.name, c.name from classes c join schools s on s.id = c.school_id
   where auth.uid() is not null and c.join_code = clean_class_code(p_code) $$;

-- where the parent's own child is enrolled, if anywhere
create or replace function parent_child_school(p_child uuid)
returns table (school_name text, class_name text, consented boolean)
language sql stable security definer set search_path = public as
$$ select s.name, c.name, cl.guardian_consent_at is not null
   from class_learners cl join classes c on c.id = cl.class_id join schools s on s.id = c.school_id
   where cl.child_id = p_child and owns_child(p_child) $$;

-- a child is in one class at a time; joining another moves them. Learning history is never touched.
create or replace function parent_join_class(p_child uuid, p_code text)
returns void language plpgsql security definer set search_path = public as
$$
declare cid uuid;
begin
  if not owns_child(p_child) or exists(select 1 from child_profiles where id = p_child and deleted_at is not null) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select id into cid from classes where join_code = clean_class_code(p_code);
  if cid is null then raise exception 'That class code is not recognised' using errcode = 'P0002'; end if;
  insert into class_learners(class_id, child_id, guardian_consent_at) values (cid, p_child, now())
  on conflict (child_id) do update
    set class_id = excluded.class_id,
        enrolled_at = case when class_learners.class_id = excluded.class_id then class_learners.enrolled_at else now() end,
        guardian_consent_at = case when class_learners.class_id = excluded.class_id
                                   then coalesce(class_learners.guardian_consent_at, now()) else now() end;
end $$;

revoke execute on function parent_lookup_class, parent_child_school, parent_join_class from public, anon;
grant execute on function parent_lookup_class, parent_child_school, parent_join_class to authenticated;
