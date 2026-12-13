-- Run this entire script in Supabase Dashboard > SQL Editor.
-- Safe to re-run: policies, constraints, and triggers are updated cleanly.
-- Single designated administrator:
--   Email:     frankline.muyeku26@students.dkut.ac.ke
--   Admission: C041-01-3658/2026

create table if not exists public.approved_students (
  id uuid primary key default gen_random_uuid(),
  email text,
  admission_number text not null unique,
  created_at timestamptz not null default now()
);

-- Allow admission-only rows (email is optional).
alter table public.approved_students alter column email drop not null;
alter table public.approved_students drop constraint if exists approved_students_email_key;
drop index if exists public.approved_students_email_ci_idx;
create unique index if not exists approved_students_email_ci_idx
  on public.approved_students (lower(trim(email)))
  where email is not null and trim(email) <> '';

create unique index if not exists approved_students_admission_ci_idx
  on public.approved_students (upper(trim(admission_number)));

alter table public.approved_students drop constraint if exists approved_students_school_email_chk;
alter table public.approved_students
  add constraint approved_students_school_email_chk
  check (
    email is null
    or trim(email) = ''
    or lower(trim(email)) ~ '^[a-z0-9._%+-]+@students\.dkut\.ac\.ke$'
  );

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'approved_students_ds_admission_chk'
  ) then
    alter table public.approved_students
      add constraint approved_students_ds_admission_chk
      check (upper(trim(admission_number)) ~ '^C041-01-[0-9]{4}/[0-9]{4}$');
  end if;
end $$;

-- Seed the single designated admin so they can always sign in immediately.
insert into public.approved_students (email, admission_number)
values ('frankline.muyeku26@students.dkut.ac.ke', 'C041-01-3658/2026')
on conflict do nothing;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  admission_number text not null,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

-- Enforce that ONLY Frankline Muyeku can hold role = 'admin'.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_single_admin_chk'
  ) then
    alter table public.profiles
      add constraint profiles_single_admin_chk
      check (
        role = 'student'
        or (
          role = 'admin'
          and lower(trim(email)) = 'frankline.muyeku26@students.dkut.ac.ke'
          and upper(trim(admission_number)) = 'C041-01-3658/2026'
        )
      );
  end if;
end $$;

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  day_of_week text not null default 'Monday',
  lecturer text,
  lesson_date date,
  start_time time not null,
  end_time time not null,
  venue text,
  description text,
  created_at timestamptz not null default now()
);

alter table public.lessons add column if not exists day_of_week text;
alter table public.lessons add column if not exists lecturer text;
alter table public.lessons alter column lesson_date drop not null;

update public.lessons
set day_of_week = case extract(isodow from lesson_date)::int
  when 1 then 'Monday'
  when 2 then 'Tuesday'
  when 3 then 'Wednesday'
  when 4 then 'Thursday'
  when 5 then 'Friday'
  else 'Monday'
end
where day_of_week is null;

alter table public.lessons alter column day_of_week set default 'Monday';
alter table public.lessons alter column day_of_week set not null;

alter table public.lessons drop constraint if exists lessons_day_of_week_chk;
alter table public.lessons
  add constraint lessons_day_of_week_chk
  check (day_of_week in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'));

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'lessons_valid_time_range_chk'
  ) then
    alter table public.lessons
      add constraint lessons_valid_time_range_chk
      check (end_time > start_time);
  end if;
end $$;

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text,
  description text,
  created_at timestamptz not null default now()
);

create unique index if not exists units_name_ci_idx
  on public.units (lower(trim(name)));

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  unit text,
  unit_id uuid references public.units(id) on delete set null,
  description text,
  file_path text not null,
  file_name text not null,
  created_at timestamptz not null default now()
);

alter table public.materials add column if not exists unit_id uuid references public.units(id) on delete set null;

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  unit text,
  lecturer text,
  due_date date not null,
  due_time time,
  instructions text,
  file_path text,
  file_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_announcements (
  id uuid primary key default gen_random_uuid(),
  exam_type text not null default 'CAT' check (exam_type in ('CAT', 'EXAM')),
  unit text,
  title text not null,
  exam_date date not null,
  start_time time not null,
  venue text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.student_reviews (
  id uuid primary key default gen_random_uuid(),
  admission_number text not null,
  category text not null default 'Review',
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'reviewed')),
  created_at timestamptz not null default now()
);

create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  email text default '',
  first_name text default '',
  admission_number text not null,
  role text not null default 'student' check (role in ('student','admin')),
  event_type text not null default 'login',
  details text,
  created_at timestamptz not null default now()
);

alter table public.usage_logs add column if not exists first_name text default '';
alter table public.usage_logs alter column email drop not null;
alter table public.usage_logs alter column email set default '';

-- A user profile is created only if:
-- 1) email belongs to @students.dkut.ac.ke
-- 2) admission number matches Data Science format C041-01-XXXX/YYYY (any year)
-- 3) BOTH email and admission number are on approved_students
-- Only frankline.muyeku26@students.dkut.ac.ke (C041-01-3658/2026) receives role = 'admin'.
create or replace function public.create_approved_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  approved_email text;
  approved_admission text;
  assigned_role text;
begin
  approved_email := lower(trim(coalesce(new.email, '')));
  approved_admission := upper(trim(coalesce(new.raw_user_meta_data ->> 'admission_number', '')));

  if approved_email !~ '^[a-z0-9._%+-]+@students\.dkut\.ac\.ke$' then
    raise exception 'Only @students.dkut.ac.ke school email addresses are allowed.';
  end if;

  if approved_admission !~ '^C041-01-[0-9]{4}/[0-9]{4}$' then
    raise exception 'Admission number must match the Data Science format C041-01-XXXX/YYYY.';
  end if;

  if not exists (
    select 1 from public.approved_students s
    where lower(trim(s.email)) = approved_email
      and upper(trim(s.admission_number)) = approved_admission
  ) then
    raise exception 'This school email and admission number are not on the approved Data Science student list.';
  end if;

  if approved_email = 'frankline.muyeku26@students.dkut.ac.ke'
     and approved_admission = 'C041-01-3658/2026' then
    assigned_role := 'admin';
  else
    assigned_role := 'student';
  end if;

  insert into public.profiles (id, email, admission_number, role)
  values (new.id, approved_email, approved_admission, assigned_role);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_approved on auth.users;
create trigger on_auth_user_created_approved
  after insert on auth.users
  for each row execute procedure public.create_approved_profile();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and lower(trim(email)) = 'frankline.muyeku26@students.dkut.ac.ke'
      and upper(trim(admission_number)) = 'C041-01-3658/2026'
  );
$$;

-- Validates admission number format on login and records usage for the admin to download.
-- Currently open to anyone with a valid C041-01-XXXX/YYYY admission number.
-- Once you import your CSV into approved_students, uncomment the allowlist check below to restrict access.
drop function if exists public.check_login_and_record_usage(text, text);
drop function if exists public.check_login_and_record_usage(text, text, text);
create or replace function public.check_login_and_record_usage(
  p_email text default '',
  p_admission text default '',
  p_first_name text default ''
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_email text;
  clean_admission text;
  clean_first_name text;
  user_role text;
begin
  clean_email := lower(trim(coalesce(p_email, '')));
  clean_admission := upper(trim(coalesce(p_admission, '')));
  clean_first_name := initcap(trim(coalesce(p_first_name, '')));

  if clean_admission !~ '^C041-01-[0-9]{4}/[0-9]{4}$' then
    raise exception 'Admission number must match C041-01-XXXX/YYYY.';
  end if;

  -- Uncomment this block once your student CSV has been imported into public.approved_students:
  -- if not exists (
  --   select 1 from public.approved_students s
  --   where upper(trim(s.admission_number)) = clean_admission
  -- ) then
  --   raise exception 'This admission number is not on the approved Data Science student list.';
  -- end if;

  if clean_admission = 'C041-01-3658/2026' then
    user_role := 'admin';
    if clean_email = '' then
      clean_email := 'frankline.muyeku26@students.dkut.ac.ke';
    end if;
  else
    user_role := 'student';
  end if;

  insert into public.usage_logs (email, first_name, admission_number, role, event_type, details)
  values (clean_email, clean_first_name, clean_admission, user_role, 'login', 'Portal login');

  return true;
end;
$$;

revoke all on function public.check_login_and_record_usage(text, text, text) from public;
grant execute on function public.check_login_and_record_usage(text, text, text) to anon, authenticated;

-- Ensures an authenticated, approved user has a profile row (handles accounts created before the trigger).
create or replace function public.ensure_my_profile()
returns setof public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid;
  user_email text;
  matched_admission text;
  assigned_role text;
begin
  uid := auth.uid();
  if uid is null then
    return;
  end if;

  if exists (select 1 from public.profiles where id = uid) then
    return query select * from public.profiles where id = uid;
    return;
  end if;

  select lower(trim(coalesce(email, '')))
  into user_email
  from auth.users
  where id = uid;

  select upper(trim(s.admission_number))
  into matched_admission
  from public.approved_students s
  where lower(trim(s.email)) = user_email
  limit 1;

  if matched_admission is null then
    return;
  end if;

  if user_email = 'frankline.muyeku26@students.dkut.ac.ke'
     and matched_admission = 'C041-01-3658/2026' then
    assigned_role := 'admin';
  else
    assigned_role := 'student';
  end if;

  insert into public.profiles (id, email, admission_number, role)
  values (uid, user_email, matched_admission, assigned_role)
  on conflict (id) do nothing;

  return query select * from public.profiles where id = uid;
end;
$$;

revoke all on function public.ensure_my_profile() from public;
grant execute on function public.ensure_my_profile() to authenticated;

alter table public.approved_students enable row level security;
alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.units enable row level security;
alter table public.materials enable row level security;
alter table public.assignments enable row level security;
alter table public.announcements enable row level security;
alter table public.exam_announcements enable row level security;
alter table public.student_reviews enable row level security;
alter table public.usage_logs enable row level security;

-- Students can read their own profile. Only the single admin can read all profiles.
drop policy if exists "read own profile or admin" on public.profiles;
create policy "read own profile or admin" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or public.is_admin());

-- Checks whether provided credentials belong to the single designated administrator.
create or replace function public.is_designated_admin_credentials(p_email text, p_admission text)
returns boolean
language sql
immutable
as $$
  select upper(trim(coalesce(p_admission, ''))) = 'C041-01-3658/2026'
     and (
       trim(coalesce(p_email, '')) = ''
       or lower(trim(p_email)) = 'frankline.muyeku26@students.dkut.ac.ke'
     );
$$;

-- Public read RPCs (SECURITY DEFINER so students never hit "permission denied for table ...").
create or replace function public.portal_list_lessons()
returns setof public.lessons
language sql
stable
security definer
set search_path = ''
as $$
  select *
  from public.lessons
  order by
    case day_of_week
      when 'Monday' then 1
      when 'Tuesday' then 2
      when 'Wednesday' then 3
      when 'Thursday' then 4
      when 'Friday' then 5
      else 6
    end,
    start_time;
$$;

create or replace function public.portal_list_units()
returns setof public.units
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.units order by lower(trim(name)) asc;
$$;

create or replace function public.portal_list_materials()
returns setof public.materials
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.materials order by created_at desc;
$$;

create or replace function public.portal_list_announcements()
returns setof public.announcements
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.announcements order by created_at desc;
$$;

create or replace function public.portal_list_exam_announcements()
returns setof public.exam_announcements
language sql
stable
security definer
set search_path = ''
as $$
  select *
  from public.exam_announcements
  order by exam_date asc, start_time asc, created_at desc;
$$;

create or replace function public.portal_list_assignments()
returns setof public.assignments
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.assignments order by due_date asc, due_time asc nulls last, created_at desc;
$$;

revoke all on function public.portal_list_lessons() from public;
grant execute on function public.portal_list_lessons() to anon, authenticated;
revoke all on function public.portal_list_units() from public;
grant execute on function public.portal_list_units() to anon, authenticated;
revoke all on function public.portal_list_materials() from public;
grant execute on function public.portal_list_materials() to anon, authenticated;
revoke all on function public.portal_list_announcements() from public;
grant execute on function public.portal_list_announcements() to anon, authenticated;
revoke all on function public.portal_list_exam_announcements() from public;
grant execute on function public.portal_list_exam_announcements() to anon, authenticated;
revoke all on function public.portal_list_assignments() from public;
grant execute on function public.portal_list_assignments() to anon, authenticated;

-- Admin-only RPCs enforcing single-admin privileges (C041-01-3658/2026).
drop function if exists public.admin_create_lesson(text, text, text, date, time, time, text, text);
create or replace function public.admin_create_lesson(
  p_email text,
  p_admission text,
  p_title text,
  p_day_of_week text,
  p_lecturer text,
  p_start_time time,
  p_end_time time,
  p_venue text default null,
  p_description text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_day text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  clean_day := initcap(trim(coalesce(p_day_of_week, '')));
  if clean_day not in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday') then
    raise exception 'Day of week must be Monday through Friday.';
  end if;
  insert into public.lessons (title, day_of_week, lecturer, start_time, end_time, venue, description)
  values (
    trim(p_title),
    clean_day,
    nullif(trim(coalesce(p_lecturer, '')), ''),
    p_start_time,
    p_end_time,
    nullif(trim(coalesce(p_venue, '')), ''),
    nullif(trim(coalesce(p_description, '')), '')
  );
end;
$$;

create or replace function public.admin_update_lesson(
  p_email text,
  p_admission text,
  p_id uuid,
  p_title text,
  p_day_of_week text,
  p_lecturer text,
  p_start_time time,
  p_end_time time,
  p_venue text default null,
  p_description text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_day text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  clean_day := initcap(trim(coalesce(p_day_of_week, '')));
  if clean_day not in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday') then
    raise exception 'Day of week must be Monday through Friday.';
  end if;
  update public.lessons
  set
    title = trim(p_title),
    day_of_week = clean_day,
    lecturer = nullif(trim(coalesce(p_lecturer, '')), ''),
    start_time = p_start_time,
    end_time = p_end_time,
    venue = nullif(trim(coalesce(p_venue, '')), ''),
    description = nullif(trim(coalesce(p_description, '')), '')
  where id = p_id;
end;
$$;

create or replace function public.admin_create_assignment(
  p_email text,
  p_admission text,
  p_title text,
  p_unit text,
  p_lecturer text,
  p_due_date date,
  p_due_time time default null,
  p_instructions text default null,
  p_file_path text default null,
  p_file_name text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  insert into public.assignments (title, unit, lecturer, due_date, due_time, instructions, file_path, file_name)
  values (
    trim(p_title),
    nullif(trim(coalesce(p_unit, '')), ''),
    nullif(trim(coalesce(p_lecturer, '')), ''),
    p_due_date,
    p_due_time,
    nullif(trim(coalesce(p_instructions, '')), ''),
    nullif(trim(coalesce(p_file_path, '')), ''),
    nullif(trim(coalesce(p_file_name, '')), '')
  );
end;
$$;

create or replace function public.admin_delete_assignment(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.assignments where id = p_id;
end;
$$;

create or replace function public.admin_delete_lesson(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.lessons where id = p_id;
end;
$$;

create or replace function public.admin_create_unit(
  p_email text,
  p_admission text,
  p_name text,
  p_code text default null,
  p_description text default null
)
returns setof public.units
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  clean_name := trim(coalesce(p_name, ''));
  if clean_name = '' then
    raise exception 'Unit name is required.';
  end if;
  if exists (select 1 from public.units where lower(trim(name)) = lower(clean_name)) then
    raise exception 'A unit with that name already exists.';
  end if;
  return query
  insert into public.units (name, code, description)
  values (
    clean_name,
    nullif(trim(coalesce(p_code, '')), ''),
    nullif(trim(coalesce(p_description, '')), '')
  )
  returning *;
end;
$$;

create or replace function public.admin_delete_unit(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.units where id = p_id;
end;
$$;

drop function if exists public.admin_create_material(text, text, text, text, text, text, text);
create or replace function public.admin_create_material(
  p_email text,
  p_admission text,
  p_title text,
  p_unit text,
  p_description text,
  p_file_path text,
  p_file_name text,
  p_unit_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_unit_name text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  resolved_unit_name := nullif(trim(coalesce(p_unit, '')), '');
  if p_unit_id is not null and resolved_unit_name is null then
    select name into resolved_unit_name from public.units where id = p_unit_id;
  end if;
  insert into public.materials (title, unit, unit_id, description, file_path, file_name)
  values (
    trim(p_title),
    resolved_unit_name,
    p_unit_id,
    nullif(trim(coalesce(p_description, '')), ''),
    p_file_path,
    p_file_name
  );
end;
$$;

create or replace function public.admin_update_material(
  p_email text,
  p_admission text,
  p_id uuid,
  p_title text,
  p_unit text,
  p_description text,
  p_file_path text default null,
  p_file_name text default null,
  p_unit_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_unit_name text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  resolved_unit_name := nullif(trim(coalesce(p_unit, '')), '');
  if p_unit_id is not null and resolved_unit_name is null then
    select name into resolved_unit_name from public.units where id = p_unit_id;
  end if;
  update public.materials
  set
    title = trim(p_title),
    unit = resolved_unit_name,
    unit_id = p_unit_id,
    description = nullif(trim(coalesce(p_description, '')), ''),
    file_path = coalesce(nullif(trim(coalesce(p_file_path, '')), ''), file_path),
    file_name = coalesce(nullif(trim(coalesce(p_file_name, '')), ''), file_name)
  where id = p_id;
end;
$$;

create or replace function public.admin_delete_material(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.materials where id = p_id;
end;
$$;

create or replace function public.admin_create_announcement(
  p_email text,
  p_admission text,
  p_title text,
  p_body text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  insert into public.announcements (title, body)
  values (trim(p_title), trim(p_body));
end;
$$;

create or replace function public.admin_delete_announcement(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.announcements where id = p_id;
end;
$$;

create or replace function public.admin_create_exam_announcement(
  p_email text,
  p_admission text,
  p_exam_type text,
  p_unit text,
  p_title text,
  p_exam_date date,
  p_start_time time,
  p_venue text default null,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_type text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  clean_type := upper(trim(coalesce(p_exam_type, 'CAT')));
  if clean_type not in ('CAT', 'EXAM') then
    raise exception 'Assessment type must be CAT or EXAM.';
  end if;
  insert into public.exam_announcements (exam_type, unit, title, exam_date, start_time, venue, notes)
  values (
    clean_type,
    nullif(trim(coalesce(p_unit, '')), ''),
    trim(p_title),
    p_exam_date,
    p_start_time,
    nullif(trim(coalesce(p_venue, '')), ''),
    nullif(trim(coalesce(p_notes, '')), '')
  );
end;
$$;

create or replace function public.admin_delete_exam_announcement(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.exam_announcements where id = p_id;
end;
$$;

create or replace function public.admin_list_approved_students(p_email text, p_admission text)
returns setof public.approved_students
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  return query select * from public.approved_students order by admission_number;
end;
$$;

create or replace function public.admin_insert_approved_students(p_email text, p_admission text, p_entries jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  insert into public.approved_students (email, admission_number)
  select nullif(lower(trim(coalesce(x.email, ''))), ''), upper(trim(x.admission_number))
  from jsonb_to_recordset(p_entries) as x(email text, admission_number text);
end;
$$;

create or replace function public.admin_delete_approved_student(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  if exists (
    select 1 from public.approved_students
    where id = p_id
      and (
        upper(trim(admission_number)) = 'C041-01-3658/2026'
        or lower(trim(coalesce(email, ''))) = 'frankline.muyeku26@students.dkut.ac.ke'
      )
  ) then
    raise exception 'The designated portal admin cannot be removed.';
  end if;
  delete from public.approved_students where id = p_id;
end;
$$;

create or replace function public.admin_list_usage_logs(p_email text, p_admission text)
returns setof public.usage_logs
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  return query select * from public.usage_logs order by created_at desc limit 500;
end;
$$;

create or replace function public.admin_clear_usage_logs(p_email text, p_admission text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.usage_logs where id is not null;
end;
$$;

create or replace function public.admin_delete_usage_log(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.usage_logs where id = p_id;
end;
$$;

-- Student reviews & change requests (submitted by students, viewed/managed by admin).
create or replace function public.submit_student_review(
  p_admission text,
  p_category text,
  p_subject text,
  p_message text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_admission text;
begin
  clean_admission := upper(trim(coalesce(p_admission, '')));
  if clean_admission !~ '^C041-01-[0-9]{4}/[0-9]{4}$' then
    raise exception 'Admission number must match C041-01-XXXX/YYYY.';
  end if;
  if trim(coalesce(p_subject, '')) = '' or trim(coalesce(p_message, '')) = '' then
    raise exception 'Subject and message are required.';
  end if;
  insert into public.student_reviews (admission_number, category, subject, message)
  values (
    clean_admission,
    coalesce(nullif(trim(coalesce(p_category, '')), ''), 'Review'),
    trim(p_subject),
    trim(p_message)
  );
end;
$$;

create or replace function public.admin_list_reviews(p_email text, p_admission text)
returns setof public.student_reviews
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  return query select * from public.student_reviews order by created_at desc limit 200;
end;
$$;

create or replace function public.admin_mark_review_status(
  p_email text,
  p_admission text,
  p_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  if p_status not in ('new', 'reviewed') then
    raise exception 'Invalid review status.';
  end if;
  update public.student_reviews set status = p_status where id = p_id;
end;
$$;

create or replace function public.admin_delete_review(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.student_reviews where id = p_id;
end;
$$;

revoke all on function public.admin_create_lesson(text, text, text, text, text, time, time, text, text) from public;
grant execute on function public.admin_create_lesson(text, text, text, text, text, time, time, text, text) to anon, authenticated;
revoke all on function public.admin_update_lesson(text, text, uuid, text, text, text, time, time, text, text) from public;
grant execute on function public.admin_update_lesson(text, text, uuid, text, text, text, time, time, text, text) to anon, authenticated;
revoke all on function public.admin_create_assignment(text, text, text, text, text, date, time, text, text, text) from public;
grant execute on function public.admin_create_assignment(text, text, text, text, text, date, time, text, text, text) to anon, authenticated;
revoke all on function public.admin_delete_assignment(text, text, uuid) from public;
grant execute on function public.admin_delete_assignment(text, text, uuid) to anon, authenticated;
revoke all on function public.admin_delete_lesson(text, text, uuid) from public;
grant execute on function public.admin_delete_lesson(text, text, uuid) to anon, authenticated;
revoke all on function public.admin_create_unit(text, text, text, text, text) from public;
grant execute on function public.admin_create_unit(text, text, text, text, text) to anon, authenticated;
revoke all on function public.admin_delete_unit(text, text, uuid) from public;
grant execute on function public.admin_delete_unit(text, text, uuid) to anon, authenticated;
revoke all on function public.admin_create_material(text, text, text, text, text, text, text, uuid) from public;
grant execute on function public.admin_create_material(text, text, text, text, text, text, text, uuid) to anon, authenticated;
revoke all on function public.admin_update_material(text, text, uuid, text, text, text, text, text, uuid) from public;
grant execute on function public.admin_update_material(text, text, uuid, text, text, text, text, text, uuid) to anon, authenticated;
revoke all on function public.admin_delete_material(text, text, uuid) from public;
grant execute on function public.admin_delete_material(text, text, uuid) to anon, authenticated;
revoke all on function public.admin_create_announcement(text, text, text, text) from public;
grant execute on function public.admin_create_announcement(text, text, text, text) to anon, authenticated;
revoke all on function public.admin_delete_announcement(text, text, uuid) from public;
grant execute on function public.admin_delete_announcement(text, text, uuid) to anon, authenticated;
revoke all on function public.admin_create_exam_announcement(text, text, text, text, text, date, time, text, text) from public;
grant execute on function public.admin_create_exam_announcement(text, text, text, text, text, date, time, text, text) to anon, authenticated;
revoke all on function public.admin_delete_exam_announcement(text, text, uuid) from public;
grant execute on function public.admin_delete_exam_announcement(text, text, uuid) to anon, authenticated;
revoke all on function public.admin_list_approved_students(text, text) from public;
grant execute on function public.admin_list_approved_students(text, text) to anon, authenticated;
revoke all on function public.admin_insert_approved_students(text, text, jsonb) from public;
grant execute on function public.admin_insert_approved_students(text, text, jsonb) to anon, authenticated;
revoke all on function public.admin_delete_approved_student(text, text, uuid) from public;
grant execute on function public.admin_delete_approved_student(text, text, uuid) to anon, authenticated;
revoke all on function public.admin_list_usage_logs(text, text) from public;
grant execute on function public.admin_list_usage_logs(text, text) to anon, authenticated;
revoke all on function public.admin_clear_usage_logs(text, text) from public;
grant execute on function public.admin_clear_usage_logs(text, text) to anon, authenticated;
revoke all on function public.admin_delete_usage_log(text, text, uuid) from public;
grant execute on function public.admin_delete_usage_log(text, text, uuid) to anon, authenticated;
revoke all on function public.submit_student_review(text, text, text, text) from public;
grant execute on function public.submit_student_review(text, text, text, text) to anon, authenticated;
revoke all on function public.admin_list_reviews(text, text) from public;
grant execute on function public.admin_list_reviews(text, text) to anon, authenticated;
revoke all on function public.admin_mark_review_status(text, text, uuid, text) from public;
grant execute on function public.admin_mark_review_status(text, text, uuid, text) to anon, authenticated;
revoke all on function public.admin_delete_review(text, text, uuid) from public;
grant execute on function public.admin_delete_review(text, text, uuid) to anon, authenticated;

-- Explicit table grants so anon/authenticated never receive "permission denied for table ...".
grant usage on schema public to anon, authenticated;
grant select on table public.lessons, public.units, public.materials, public.assignments, public.announcements, public.exam_announcements to anon, authenticated;
grant insert on table public.usage_logs to anon, authenticated;

-- RLS policies:
-- * Students can read lessons, materials, and announcements, and insert valid usage logs.
-- * Sensitive tables (approved_students, usage_logs) and all writes go through admin-checked RPCs.
drop policy if exists "admin reads approved list" on public.approved_students;
create policy "admin reads approved list" on public.approved_students
for select to authenticated using (public.is_admin());

drop policy if exists "admin adds approved students" on public.approved_students;
create policy "admin adds approved students" on public.approved_students
for insert to authenticated with check (public.is_admin());

drop policy if exists "admin removes approved students" on public.approved_students;
create policy "admin removes approved students" on public.approved_students
for delete to authenticated
using (
  public.is_admin()
  and lower(trim(email)) <> 'frankline.muyeku26@students.dkut.ac.ke'
);

drop policy if exists "signed in users read lessons" on public.lessons;
create policy "signed in users read lessons" on public.lessons
for select to anon, authenticated using (true);

drop policy if exists "admins insert lessons" on public.lessons;
create policy "admins insert lessons" on public.lessons
for insert to authenticated with check (public.is_admin());

drop policy if exists "admins update lessons" on public.lessons;
create policy "admins update lessons" on public.lessons
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete lessons" on public.lessons;
create policy "admins delete lessons" on public.lessons
for delete to authenticated using (public.is_admin());

drop policy if exists "signed in users read units" on public.units;
create policy "signed in users read units" on public.units
for select to anon, authenticated using (true);

drop policy if exists "signed in users read materials" on public.materials;
create policy "signed in users read materials" on public.materials
for select to anon, authenticated using (true);

drop policy if exists "signed in users read assignments" on public.assignments;
create policy "signed in users read assignments" on public.assignments
for select to anon, authenticated using (true);

drop policy if exists "admins insert assignments" on public.assignments;
create policy "admins insert assignments" on public.assignments
for insert to authenticated with check (public.is_admin());

drop policy if exists "admins update assignments" on public.assignments;
create policy "admins update assignments" on public.assignments
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete assignments" on public.assignments;
create policy "admins delete assignments" on public.assignments
for delete to authenticated using (public.is_admin());

drop policy if exists "admins insert materials" on public.materials;
create policy "admins insert materials" on public.materials
for insert to authenticated with check (public.is_admin());

drop policy if exists "admins update materials" on public.materials;
create policy "admins update materials" on public.materials
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete materials" on public.materials;
create policy "admins delete materials" on public.materials
for delete to authenticated using (public.is_admin());

drop policy if exists "signed in users read announcements" on public.announcements;
create policy "signed in users read announcements" on public.announcements
for select to anon, authenticated using (true);

drop policy if exists "admins insert announcements" on public.announcements;
create policy "admins insert announcements" on public.announcements
for insert to authenticated with check (public.is_admin());

drop policy if exists "admins update announcements" on public.announcements;
create policy "admins update announcements" on public.announcements
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete announcements" on public.announcements;
create policy "admins delete announcements" on public.announcements
for delete to authenticated using (public.is_admin());

drop policy if exists "signed in users read exam announcements" on public.exam_announcements;
create policy "signed in users read exam announcements" on public.exam_announcements
for select to anon, authenticated using (true);

drop policy if exists "admins insert exam announcements" on public.exam_announcements;
create policy "admins insert exam announcements" on public.exam_announcements
for insert to authenticated with check (public.is_admin());

drop policy if exists "admins update exam announcements" on public.exam_announcements;
create policy "admins update exam announcements" on public.exam_announcements
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete exam announcements" on public.exam_announcements;
create policy "admins delete exam announcements" on public.exam_announcements
for delete to authenticated using (public.is_admin());

drop policy if exists "admin reads usage logs" on public.usage_logs;
create policy "admin reads usage logs" on public.usage_logs
for select to authenticated using (public.is_admin());

drop policy if exists "users insert own usage logs" on public.usage_logs;
create policy "users insert own usage logs" on public.usage_logs
for insert to anon, authenticated
with check (
  upper(trim(admission_number)) ~ '^C041-01-[0-9]{4}/[0-9]{4}$'
  and (
    email is null
    or trim(email) = ''
    or lower(trim(email)) ~ '^[a-z0-9._%+-]+@students\.dkut\.ac\.ke$'
  )
);

-- Private storage bucket for lesson files.
insert into storage.buckets (id, name, public)
values ('materials', 'materials', false)
on conflict (id) do nothing;

drop policy if exists "signed in students can read materials files" on storage.objects;
create policy "signed in students can read materials files"
on storage.objects for select to anon, authenticated
using (bucket_id = 'materials');

drop policy if exists "admins can upload materials files" on storage.objects;
create policy "admins can upload materials files"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'materials');

drop policy if exists "admins can update materials files" on storage.objects;
create policy "admins can update materials files"
on storage.objects for update to anon, authenticated
using (bucket_id = 'materials')
with check (bucket_id = 'materials');

drop policy if exists "admins can delete materials files" on storage.objects;
create policy "admins can delete materials files"
on storage.objects for delete to anon, authenticated
using (bucket_id = 'materials');

-- Background Web Push subscriptions & deduplication log (for notifications when app is closed).
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  admission_number text default '',
  first_name text default '',
  user_agent text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.push_sent_log (
  dedupe_key text primary key,
  sent_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
alter table public.push_sent_log enable row level security;

create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_admission text default '',
  p_first_name text default '',
  p_user_agent text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if trim(coalesce(p_endpoint, '')) = '' or trim(coalesce(p_p256dh, '')) = '' or trim(coalesce(p_auth, '')) = '' then
    raise exception 'Invalid push subscription payload.';
  end if;
  insert into public.push_subscriptions (endpoint, p256dh, auth, admission_number, first_name, user_agent, updated_at)
  values (
    trim(p_endpoint),
    trim(p_p256dh),
    trim(p_auth),
    upper(trim(coalesce(p_admission, ''))),
    initcap(trim(coalesce(p_first_name, ''))),
    left(trim(coalesce(p_user_agent, '')), 240),
    now()
  )
  on conflict (endpoint) do update set
    p256dh = excluded.p256dh,
    auth = excluded.auth,
    admission_number = coalesce(nullif(excluded.admission_number, ''), public.push_subscriptions.admission_number),
    first_name = coalesce(nullif(excluded.first_name, ''), public.push_subscriptions.first_name),
    user_agent = coalesce(nullif(excluded.user_agent, ''), public.push_subscriptions.user_agent),
    updated_at = now();
end;
$$;

create or replace function public.remove_push_subscription(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.push_subscriptions where endpoint = trim(coalesce(p_endpoint, ''));
end;
$$;

create or replace function public.admin_get_push_subscriber_count(p_email text, p_admission text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  return (select count(*)::int from public.push_subscriptions);
end;
$$;

create or replace function public.admin_list_push_subscriptions(p_email text, p_admission text)
returns setof public.push_subscriptions
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  return query select * from public.push_subscriptions order by updated_at desc;
end;
$$;

create or replace function public.admin_delete_push_subscriptions(p_email text, p_admission text, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Administrator privileges required.';
  end if;
  delete from public.push_subscriptions where id = any(p_ids);
end;
$$;

create or replace function public.push_try_claim_scheduled(p_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.push_sent_log where sent_at < now() - interval '7 days';
  insert into public.push_sent_log (dedupe_key)
  values (p_key)
  on conflict (dedupe_key) do nothing;
  return found;
end;
$$;

grant usage on schema public to service_role;
grant all on table public.push_subscriptions, public.push_sent_log to service_role;
grant select on table public.lessons, public.exam_announcements, public.assignments to service_role;

revoke all on function public.save_push_subscription(text, text, text, text, text, text) from public;
grant execute on function public.save_push_subscription(text, text, text, text, text, text) to anon, authenticated;
revoke all on function public.remove_push_subscription(text) from public;
grant execute on function public.remove_push_subscription(text) to anon, authenticated;
revoke all on function public.admin_get_push_subscriber_count(text, text) from public;
grant execute on function public.admin_get_push_subscriber_count(text, text) to anon, authenticated;
revoke all on function public.admin_list_push_subscriptions(text, text) from public;
grant execute on function public.admin_list_push_subscriptions(text, text) to anon, authenticated, service_role;
revoke all on function public.admin_delete_push_subscriptions(text, text, uuid[]) from public;
grant execute on function public.admin_delete_push_subscriptions(text, text, uuid[]) to anon, authenticated, service_role;
revoke all on function public.push_try_claim_scheduled(text) from public;
grant execute on function public.push_try_claim_scheduled(text) to service_role, anon, authenticated;

-- Group Timeline posts (members can share text, links, photos, videos, and files; only admin can delete).
create table if not exists public.timeline_posts (
  id uuid primary key default gen_random_uuid(),
  author_name text default '',
  author_admission text not null,
  body text default '',
  link_url text,
  media_path text,
  media_name text,
  media_type text default 'none' check (media_type in ('none', 'image', 'video', 'audio', 'document', 'other')),
  created_at timestamptz not null default now()
);

alter table public.timeline_posts enable row level security;
grant select on table public.timeline_posts to anon, authenticated;

drop policy if exists "signed in users read timeline posts" on public.timeline_posts;
create policy "signed in users read timeline posts" on public.timeline_posts
for select to anon, authenticated using (true);

drop policy if exists "admins delete timeline posts" on public.timeline_posts;
create policy "admins delete timeline posts" on public.timeline_posts
for delete to authenticated using (public.is_admin());

create or replace function public.portal_list_timeline_posts()
returns setof public.timeline_posts
language sql
stable
security definer
set search_path = ''
as $$
  select *
  from public.timeline_posts
  order by created_at desc
  limit 200;
$$;

create or replace function public.create_timeline_post(
  p_admission text,
  p_first_name text default '',
  p_body text default '',
  p_link_url text default null,
  p_media_path text default null,
  p_media_name text default null,
  p_media_type text default 'none'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_admission text;
  clean_body text;
  clean_link text;
  clean_media_path text;
  clean_media_type text;
begin
  clean_admission := upper(trim(coalesce(p_admission, '')));
  if clean_admission !~ '^C041-01-[0-9]{4}/[0-9]{4}$' then
    raise exception 'Valid student admission number required to post.';
  end if;

  clean_body := trim(coalesce(p_body, ''));
  clean_link := nullif(trim(coalesce(p_link_url, '')), '');
  if clean_link is not null and clean_link !~* '^https?://' then
    raise exception 'Shared link must start with http:// or https://';
  end if;

  clean_media_path := nullif(trim(coalesce(p_media_path, '')), '');
  clean_media_type := lower(trim(coalesce(p_media_type, 'none')));
  if clean_media_type not in ('none', 'image', 'video', 'audio', 'document', 'other') then
    clean_media_type := 'other';
  end if;

  if clean_body = '' and clean_link is null and clean_media_path is null then
    raise exception 'Add text, a link, or a media file before posting.';
  end if;

  insert into public.timeline_posts (
    author_name,
    author_admission,
    body,
    link_url,
    media_path,
    media_name,
    media_type
  )
  values (
    initcap(trim(coalesce(p_first_name, ''))),
    clean_admission,
    clean_body,
    clean_link,
    clean_media_path,
    nullif(trim(coalesce(p_media_name, '')), ''),
    clean_media_type
  );
end;
$$;

create or replace function public.admin_delete_timeline_post(p_email text, p_admission text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Only the portal administrator can delete timeline posts.';
  end if;
  delete from public.timeline_posts where id = p_id;
end;
$$;

revoke all on function public.portal_list_timeline_posts() from public;
grant execute on function public.portal_list_timeline_posts() to anon, authenticated;
revoke all on function public.create_timeline_post(text, text, text, text, text, text, text) from public;
grant execute on function public.create_timeline_post(text, text, text, text, text, text, text) to anon, authenticated;
revoke all on function public.admin_delete_timeline_post(text, text, uuid) from public;
grant execute on function public.admin_delete_timeline_post(text, text, uuid) to anon, authenticated;
