-- Run this entire script in Supabase Dashboard > SQL Editor.
-- Safe to re-run: policies, constraints, and triggers are updated cleanly.
-- Single designated administrator:
--   Email:     frankline.muyeku26@students.dkut.ac.ke
--   Admission: C041-01-3658/2026

create table if not exists public.approved_students (
  id uuid primary key default gen_random_uuid(),
  email text,
  admission_number text not null unique,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

-- Allow admission-only rows (email is optional) and ensure full_name exists on older schemas.
alter table public.approved_students alter column email drop not null;
alter table public.approved_students add column if not exists full_name text not null default '';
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

-- Seed all 95 approved BSc Data Science & Analytics students (synced from DATA SCIENCE AND ANALYTICS STUDENT LIST.xlsx)
insert into public.approved_students (email, admission_number, full_name)
values
  (null, 'C041-01-1433/2026', 'Precious Waithira Jomo'),
  (null, 'C041-01-1434/2026', 'Mutuma Innocent Kibe'),
  (null, 'C041-01-1435/2026', 'Irungu Victor Mwangi'),
  (null, 'C041-01-1436/2026', 'Waithuki Teddy Mbatia'),
  (null, 'C041-01-1437/2026', 'Micheni Keith Mutugi'),
  (null, 'C041-01-1438/2026', 'Aisha Amida Bilal'),
  (null, 'C041-01-1439/2026', 'Wandia Elizabeth'),
  (null, 'C041-01-1440/2026', 'Watuha Muthoni Cecilia'),
  (null, 'C041-01-1441/2026', 'Kiuma Mohamed Kihiu'),
  (null, 'C041-01-1442/2026', 'Wanjima Jane Wangari'),
  (null, 'C041-01-1443/2026', 'Gichinga Simon Gacau'),
  (null, 'C041-01-1444/2026', 'Kamau Elijahblue Gichimu'),
  (null, 'C041-01-1445/2026', 'Mwisa Bruno Wambua'),
  (null, 'C041-01-1446/2026', 'Thuo Lawrence Stephen Maina'),
  (null, 'C041-01-1447/2026', 'Wainaina Isaiah Watatua'),
  (null, 'C041-01-1448/2026', 'Mbuthia Elijah Gichimu'),
  (null, 'C041-01-1449/2026', 'Ngugi Leon Joe Njenga'),
  (null, 'C041-01-1450/2026', 'Mwaniki Tracy Wanjiru'),
  (null, 'C041-01-1451/2026', 'Wanjiru Joan Wairimu'),
  (null, 'C041-01-1452/2026', 'Gitau Perish Wambui'),
  (null, 'C041-01-1453/2026', 'Kamau Agnes Nyambura'),
  (null, 'C041-01-1454/2026', 'Wambui Aston Mwangi'),
  (null, 'C041-01-1455/2026', 'Koech Jean Jerono'),
  (null, 'C041-01-1456/2026', 'Braithwaite Moses .A. Lumbasi'),
  (null, 'C041-01-1457/2026', 'Kamau Edison Kenyatta'),
  (null, 'C041-01-1458/2026', 'Mucangi Brian Telvin Karani'),
  (null, 'C041-01-1459/2026', 'Gitau Clement Macharia'),
  (null, 'C041-01-1460/2026', 'Mwiti Sharon Kendi'),
  (null, 'C041-01-1461/2026', 'Muchiri Njoki Joy'),
  (null, 'C041-01-1462/2026', 'Muiruri John Kiarie'),
  (null, 'C041-01-1463/2026', 'Mwaniki Alice Wavinya'),
  (null, 'C041-01-1464/2026', 'Ndaka Derrick Mutunga'),
  (null, 'C041-01-1465/2026', 'Samuel Benard Mumo'),
  (null, 'C041-01-1466/2026', 'Samuel Geoffrey Mwangi'),
  (null, 'C041-01-1467/2026', 'Muli Cecilia Katheo'),
  (null, 'C041-01-1468/2026', 'Kariha Peter Chege'),
  (null, 'C041-01-1469/2026', 'Gitonga Ronald Muthomi'),
  (null, 'C041-01-1470/2026', 'Mutwiri Uday Kithinji'),
  (null, 'C041-01-1471/2026', 'Musembi Dennis Kyalo'),
  (null, 'C041-01-1472/2026', 'Mbithi Brian Musau'),
  (null, 'C041-01-1473/2026', 'Wang''ombe Elvis Gakuo'),
  (null, 'C041-01-1474/2026', 'Lekisima Amazon Leruyan'),
  (null, 'C041-01-1475/2026', 'Makumba Trevor Carson'),
  (null, 'C041-01-1476/2026', 'Were Adrian Netia'),
  (null, 'C041-01-1477/2026', 'Jesse Kiplimo'),
  (null, 'C041-01-1478/2026', 'Morgan Kipchirchir Sawe'),
  (null, 'C041-01-1479/2026', 'Tella Aluso Philice'),
  (null, 'C041-01-1480/2026', 'Wafula Benjamin'),
  (null, 'C041-01-1481/2026', 'Kariuki Faith Ngina'),
  (null, 'C041-01-1482/2026', 'Nganga Samuel Njuguna'),
  (null, 'C041-01-1483/2026', 'Goro Michael Gatei'),
  (null, 'C041-01-1484/2026', 'Neema Audrey Susannah'),
  (null, 'C041-01-1485/2026', 'Eugine Kiplimo'),
  (null, 'C041-01-1486/2026', 'Japheth Iyesuni'),
  (null, 'C041-01-1487/2026', 'Jessica Anne Angom'),
  (null, 'C041-01-1488/2026', 'Cherono Beryl'),
  (null, 'C041-01-1489/2026', 'Magdaline Chepkoech'),
  (null, 'C041-01-1490/2026', 'Moses Antonio'),
  (null, 'C041-01-1491/2026', 'Musyoki Martin Muli'),
  (null, 'C041-01-1492/2026', 'Mwangi Franklin Waruiru'),
  (null, 'C041-01-1493/2026', 'Ifedha Givens'),
  (null, 'C041-01-1494/2026', 'Seth Kirui Kawon'),
  (null, 'C041-01-1495/2026', 'Kipserem Jacob Kipkazi'),
  (null, 'C041-01-1496/2026', 'Wanjiku Alex Irungu'),
  (null, 'C041-01-1497/2026', 'Seleka Alvine Mauku'),
  (null, 'C041-01-1498/2026', 'Xavier Wafula'),
  (null, 'C041-01-1499/2026', 'Shisia Ernest Wangila'),
  (null, 'C041-01-1500/2026', 'Karisa Moses Safari'),
  (null, 'C041-01-1501/2026', 'Samuel Ambolwa Obiri'),
  (null, 'C041-01-1502/2026', 'Anjela Chesino'),
  (null, 'C041-01-1503/2026', 'Ryan Kiplimo Kipsanai'),
  (null, 'C041-01-1504/2026', 'Mark Thomson Asuma Bengo'),
  (null, 'C041-01-1505/2026', 'Rehema Rachel Mogire'),
  (null, 'C041-01-1506/2026', 'Abigael Milele Achayo'),
  (null, 'C041-01-1507/2026', 'Njenga David Wainaina'),
  (null, 'C041-01-1508/2026', 'Nicole Sasha Ochieng'),
  (null, 'C041-01-1509/2026', 'Ogato Abigail Kwamboka'),
  (null, 'C041-01-1510/2026', 'Nancy Moraa Ogamba'),
  (null, 'C041-01-1511/2026', 'Omollo John Philip'),
  (null, 'C041-01-1512/2026', 'Abdirahim Shueb Noor'),
  (null, 'C041-01-3383/2026', 'Dancan Wafula Juma'),
  (null, 'C041-01-3588/2026', 'Otieno Larry Byrone'),
  (null, 'C041-01-3642/2026', 'Muthoni Blessing Nyakio'),
  ('frankline.muyeku26@students.dkut.ac.ke', 'C041-01-3658/2026', 'Frankline Muyeku'),
  (null, 'C041-01-3666/2026', 'Kariuki Immanuel Paul Mbuthia'),
  (null, 'C041-01-3757/2026', 'Kariuki Peter Mwaura'),
  (null, 'C041-01-3764/2026', 'Magu Dorothy Wandia'),
  (null, 'C041-01-3769/2026', 'Murage Augustine Gitiba'),
  (null, 'C041-01-3778/2026', 'Nganga Dennis Muigai'),
  (null, 'C041-01-3347/2026', 'Valentine Wanjiru Mburu'),
  (null, 'C041-01-3845/2026', 'Pius Munene Mwai'),
  (null, 'C041-01-3846/2026', 'Lordine Valentine Okello'),
  (null, 'C041-01-0655/2026', 'Audrey Yego Cheptiony'),
  (null, 'C041-01-0804/2026', 'Ashley Oguta'),
  (null, 'C041-01-3631/2026', 'Stacy Muyaku')
on conflict (admission_number) do update set
  full_name = coalesce(nullif(trim(excluded.full_name), ''), public.approved_students.full_name),
  email = coalesce(nullif(trim(excluded.email), ''), public.approved_students.email);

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

-- Matches entered first/second/other name tokens against a student's registered full_name.
create or replace function public.does_name_match_record(p_entered text, p_full_name text)
returns boolean
language plpgsql
immutable
as $$
declare
  record_tokens text[] := array[]::text[];
  entered_tokens text[] := array[]::text[];
  part text;
  cleaned text;
begin
  if trim(coalesce(p_entered, '')) = '' or trim(coalesce(p_full_name, '')) = '' then
    return false;
  end if;

  for part in
    select unnest(regexp_split_to_array(lower(trim(p_full_name)), '[\s.,;]+'))
  loop
    cleaned := regexp_replace(regexp_replace(part, '[''’`-]', '', 'g'), '[^a-z]', '', 'g');
    if length(cleaned) >= 2 then
      record_tokens := array_append(record_tokens, cleaned);
    end if;
  end loop;

  for part in
    select unnest(regexp_split_to_array(lower(trim(p_entered)), '[\s.,;]+'))
  loop
    cleaned := regexp_replace(regexp_replace(part, '[''’`-]', '', 'g'), '[^a-z]', '', 'g');
    if length(cleaned) >= 2 then
      entered_tokens := array_append(entered_tokens, cleaned);
    end if;
  end loop;

  if coalesce(array_length(entered_tokens, 1), 0) = 0 or coalesce(array_length(record_tokens, 1), 0) = 0 then
    return false;
  end if;

  for part in select unnest(entered_tokens)
  loop
    if not (part = any(record_tokens)) then
      return false;
    end if;
  end loop;

  return true;
end;
$$;

-- Validates admission number + registered name on login and records usage for the admin.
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
  clean_entered_name text;
  matched_full_name text;
  matched_email text;
  user_role text;
begin
  clean_email := lower(trim(coalesce(p_email, '')));
  clean_admission := upper(trim(coalesce(p_admission, '')));
  clean_entered_name := initcap(trim(regexp_replace(coalesce(p_first_name, ''), '\s+', ' ', 'g')));

  if clean_admission !~ '^C041-01-[0-9]{4}/[0-9]{4}$' then
    raise exception 'Admission number must match C041-01-XXXX/YYYY.';
  end if;

  select trim(coalesce(s.full_name, '')), lower(trim(coalesce(s.email, '')))
  into matched_full_name, matched_email
  from public.approved_students s
  where upper(trim(s.admission_number)) = clean_admission
  limit 1;

  if not found then
    raise exception 'This admission number is not on the approved Data Science student list.';
  end if;

  if matched_full_name <> '' and not public.does_name_match_record(clean_entered_name, matched_full_name) then
    raise exception 'The entered name does not match any name registered for this admission number.';
  end if;

  if clean_admission = 'C041-01-3658/2026' then
    user_role := 'admin';
    if clean_email = '' then
      clean_email := coalesce(nullif(matched_email, ''), 'frankline.muyeku26@students.dkut.ac.ke');
    end if;
  else
    user_role := 'student';
    if clean_email = '' then
      clean_email := matched_email;
    end if;
  end if;

  insert into public.usage_logs (email, first_name, admission_number, role, event_type, details)
  values (clean_email, clean_entered_name, clean_admission, user_role, 'login', 'Portal login');

  return true;
end;
$$;

create or replace function public.verify_student_login(
  p_admission text,
  p_name text,
  p_email text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_email text;
  clean_admission text;
  clean_entered_name text;
  matched_full_name text;
  matched_email text;
  user_role text;
begin
  clean_email := lower(trim(coalesce(p_email, '')));
  clean_admission := upper(trim(coalesce(p_admission, '')));
  clean_entered_name := initcap(trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')));

  if clean_entered_name = '' then
    raise exception 'Enter your first or second name.';
  end if;

  if clean_admission !~ '^C041-01-[0-9]{4}/[0-9]{4}$' then
    raise exception 'Admission number must match C041-01-XXXX/YYYY.';
  end if;

  select trim(coalesce(s.full_name, '')), lower(trim(coalesce(s.email, '')))
  into matched_full_name, matched_email
  from public.approved_students s
  where upper(trim(s.admission_number)) = clean_admission
  limit 1;

  if not found then
    raise exception 'This admission number is not on the approved Data Science student list.';
  end if;

  if matched_full_name <> '' and not public.does_name_match_record(clean_entered_name, matched_full_name) then
    raise exception 'The entered name does not match any name registered for this admission number.';
  end if;

  if clean_admission = 'C041-01-3658/2026' then
    user_role := 'admin';
    if clean_email = '' then
      clean_email := coalesce(nullif(matched_email, ''), 'frankline.muyeku26@students.dkut.ac.ke');
    end if;
  else
    user_role := 'student';
    if clean_email = '' then
      clean_email := matched_email;
    end if;
  end if;

  insert into public.usage_logs (email, first_name, admission_number, role, event_type, details)
  values (clean_email, clean_entered_name, clean_admission, user_role, 'login', 'Portal login');

  return jsonb_build_object(
    'ok', true,
    'admission_number', clean_admission,
    'full_name', matched_full_name,
    'entered_name', clean_entered_name,
    'email', clean_email,
    'role', user_role
  );
end;
$$;

revoke all on function public.check_login_and_record_usage(text, text, text) from public;
grant execute on function public.check_login_and_record_usage(text, text, text) to anon, authenticated;
revoke all on function public.verify_student_login(text, text, text) from public;
grant execute on function public.verify_student_login(text, text, text) to anon, authenticated;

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
  insert into public.approved_students (email, admission_number, full_name)
  select
    nullif(lower(trim(coalesce(x.email, ''))), ''),
    upper(trim(x.admission_number)),
    trim(regexp_replace(coalesce(x.full_name, ''), '\s+', ' ', 'g'))
  from jsonb_to_recordset(p_entries) as x(email text, admission_number text, full_name text)
  on conflict (admission_number) do update set
    full_name = coalesce(nullif(trim(excluded.full_name), ''), public.approved_students.full_name),
    email = coalesce(nullif(trim(excluded.email), ''), public.approved_students.email);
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

-- Global portal settings (used for admin-controlled holiday/festive visuals & jokes).
create table if not exists public.portal_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.portal_settings enable row level security;
grant select on table public.portal_settings to anon, authenticated;

drop policy if exists "anyone reads portal settings" on public.portal_settings;
create policy "anyone reads portal settings" on public.portal_settings
for select to anon, authenticated using (true);

create or replace function public.portal_get_setting(p_key text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select value
  from public.portal_settings
  where key = trim(coalesce(p_key, ''))
  limit 1;
$$;

create or replace function public.admin_set_setting(
  p_email text,
  p_admission text,
  p_key text,
  p_value jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_key text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Only the portal administrator can update portal settings.';
  end if;

  clean_key := trim(coalesce(p_key, ''));
  if clean_key = '' then
    raise exception 'Setting key is required.';
  end if;

  insert into public.portal_settings (key, value, updated_at)
  values (clean_key, coalesce(p_value, '{}'::jsonb), now())
  on conflict (key) do update set
    value = excluded.value,
    updated_at = now();

  return coalesce(p_value, '{}'::jsonb);
end;
$$;

revoke all on function public.portal_get_setting(text) from public;
grant execute on function public.portal_get_setting(text) to anon, authenticated;
revoke all on function public.admin_set_setting(text, text, text, jsonb) from public;
grant execute on function public.admin_set_setting(text, text, text, jsonb) to anon, authenticated;

-- Seed JAN 2027 DS 1.1 End of Semester Regular Exams Timetable safely without duplicates.
insert into public.exam_announcements (exam_type, unit, title, exam_date, start_time, venue, notes)
select v.exam_type, v.unit, v.title, v.exam_date::date, v.start_time::time, v.venue, v.notes
from (
  values
    ('EXAM', 'CIT 1101 · Introduction to Programming', 'Introduction to Programming (DS 1.1)', '2027-01-11', '11:00', 'RC15/RC14', '11:00 AM – 1:00 PM · Count: 110 · Chief Inv: S. Muchina · Asst Inv: Dr. Elizabeth, Hellen'),
    ('EXAM', 'SMA 1108 · Algebra', 'Algebra (DS 1.1)', '2027-01-12', '11:00', 'RC13/RC15', '11:00 AM – 1:00 PM · Count: 110 · Chief Inv: P. Ndungu · Asst Inv: Wachepele, P. Ndungu'),
    ('EXAM', 'IGS 1104 · Introduction to Philosophy and Critical Thinking', 'Introduction to Philosophy & Critical Thinking (DS 1.1)', '2027-01-14', '14:00', 'RC13 / RC15 / PGD Seminar Rm', '2:00 PM – 4:00 PM · Count: 120 · Chief Inv: Dr. Wandeto · Asst Inv: Dr. Jane, Dr. Maina, Dr. Muchiri, Hellen'),
    ('EXAM', 'SMA 1105 · Discrete Mathematics', 'Discrete Mathematics (DS 1.1)', '2027-01-15', '11:00', 'RC13/RC14', '11:00 AM – 1:00 PM · Count: 120 · Chief Inv: Dr. Wandeto · Asst Inv: Dr. Maina, Dr. Muchiri'),
    ('EXAM', 'CIT 1100 · Introduction to Data Science and Analytics', 'Introduction to Data Science & Analytics (DS 1.1)', '2027-01-19', '11:00', 'RC15/RC13', '11:00 AM – 1:00 PM · Count: 110 · Chief Inv: Dr. Maina · Asst Inv: D. Wachepele'),
    ('EXAM', 'CIT 3204 · Computer Systems Organisation and Architecture', 'Computer Systems Organisation & Architecture (DS 1.1)', '2027-01-21', '11:00', 'RC13/RC14', '11:00 AM – 1:00 PM · Count: 110 · Chief Inv: Wachepele · Asst Inv: Hellen, Dr. Jane, Muchiri, Kinyanjui'),
    ('EXAM', 'HNS 1100 · Gender, HIV/AIDS and Substance Abuse', 'Gender, HIV/AIDS & Substance Abuse (DS 1.1)', '2027-01-22', '08:00', 'ONLINE', '8:00 AM – 6:00 PM · Count: 120 · Online Examination')
) as v(exam_type, unit, title, exam_date, start_time, venue, notes)
where not exists (
  select 1
  from public.exam_announcements e
  where e.exam_date = v.exam_date::date
    and upper(trim(e.title)) = upper(trim(v.title))
);

-- Update RPCs so admin can edit units, assignments, announcements, and CATs/Exams,
-- and student RPC so students see their submitted review queue & reviewed alerts.
create or replace function public.admin_update_unit(
  p_email text,
  p_admission text,
  p_id uuid,
  p_name text,
  p_code text default '',
  p_description text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Only the portal administrator can edit course units.';
  end if;
  clean_name := trim(coalesce(p_name, ''));
  if clean_name = '' then
    raise exception 'Unit name is required.';
  end if;

  update public.units
  set
    name = clean_name,
    code = nullif(trim(coalesce(p_code, '')), ''),
    description = nullif(trim(coalesce(p_description, '')), '')
  where id = p_id;

  update public.materials
  set unit = clean_name
  where unit_id = p_id;
end;
$$;

create or replace function public.admin_update_assignment(
  p_email text,
  p_admission text,
  p_id uuid,
  p_title text,
  p_unit text default '',
  p_lecturer text default '',
  p_due_date date default null,
  p_due_time time default null,
  p_instructions text default '',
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
    raise exception 'Only the portal administrator can edit assignments.';
  end if;
  update public.assignments
  set
    title = trim(coalesce(p_title, title)),
    unit = nullif(trim(coalesce(p_unit, '')), ''),
    lecturer = nullif(trim(coalesce(p_lecturer, '')), ''),
    due_date = coalesce(p_due_date, due_date),
    due_time = p_due_time,
    instructions = nullif(trim(coalesce(p_instructions, '')), ''),
    file_path = coalesce(nullif(trim(coalesce(p_file_path, '')), ''), file_path),
    file_name = coalesce(nullif(trim(coalesce(p_file_name, '')), ''), file_name)
  where id = p_id;
end;
$$;

create or replace function public.admin_update_announcement(
  p_email text,
  p_admission text,
  p_id uuid,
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
    raise exception 'Only the portal administrator can edit announcements.';
  end if;
  update public.announcements
  set
    title = trim(coalesce(p_title, title)),
    body = trim(coalesce(p_body, body))
  where id = p_id;
end;
$$;

create or replace function public.admin_update_exam_announcement(
  p_email text,
  p_admission text,
  p_id uuid,
  p_exam_type text,
  p_unit text,
  p_title text,
  p_exam_date date,
  p_start_time time,
  p_venue text default '',
  p_notes text default ''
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
    raise exception 'Only the portal administrator can edit CATs or Exams.';
  end if;
  clean_type := case when upper(trim(coalesce(p_exam_type, ''))) = 'EXAM' then 'EXAM' else 'CAT' end;

  update public.exam_announcements
  set
    exam_type = clean_type,
    unit = nullif(trim(coalesce(p_unit, '')), ''),
    title = trim(coalesce(p_title, title)),
    exam_date = coalesce(p_exam_date, exam_date),
    start_time = coalesce(p_start_time, start_time),
    venue = nullif(trim(coalesce(p_venue, '')), ''),
    notes = nullif(trim(coalesce(p_notes, '')), '')
  where id = p_id;
end;
$$;

create or replace function public.portal_list_my_reviews(p_admission text)
returns setof public.student_reviews
language sql
stable
security definer
set search_path = ''
as $$
  select *
  from public.student_reviews
  where upper(trim(admission_number)) = upper(trim(coalesce(p_admission, '')))
  order by created_at desc
  limit 50;
$$;

revoke all on function public.admin_update_unit(text, text, uuid, text, text, text) from public;
grant execute on function public.admin_update_unit(text, text, uuid, text, text, text) to anon, authenticated;
revoke all on function public.admin_update_assignment(text, text, uuid, text, text, text, date, time, text, text, text) from public;
grant execute on function public.admin_update_assignment(text, text, uuid, text, text, text, date, time, text, text, text) to anon, authenticated;
revoke all on function public.admin_update_announcement(text, text, uuid, text, text) from public;
grant execute on function public.admin_update_announcement(text, text, uuid, text, text) to anon, authenticated;
revoke all on function public.admin_update_exam_announcement(text, text, uuid, text, text, text, date, time, text, text) from public;
grant execute on function public.admin_update_exam_announcement(text, text, uuid, text, text, text, date, time, text, text) to anon, authenticated;
revoke all on function public.portal_list_my_reviews(text) from public;
grant execute on function public.portal_list_my_reviews(text) to anon, authenticated;

-- Student profile pictures (immediately active on upload; admin can refute/delete & alert student).
create table if not exists public.student_profile_photos (
  admission_number text primary key,
  full_name text not null default '',
  photo_path text,
  status text not null default 'active' check (status in ('active', 'rejected')),
  rejection_reason text,
  rejected_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.student_profile_photos enable row level security;
grant select on table public.student_profile_photos to anon, authenticated;

drop policy if exists "anyone reads active profile photos" on public.student_profile_photos;
create policy "anyone reads active profile photos" on public.student_profile_photos
for select to anon, authenticated using (true);

create or replace function public.portal_get_my_profile_photo(p_admission text)
returns setof public.student_profile_photos
language sql
stable
security definer
set search_path = ''
as $$
  select *
  from public.student_profile_photos
  where admission_number = upper(trim(coalesce(p_admission, '')))
  limit 1;
$$;

create or replace function public.upsert_my_profile_photo(
  p_admission text,
  p_full_name text default '',
  p_photo_path text default ''
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_admission text;
  clean_path text;
  old_path text;
begin
  clean_admission := upper(trim(coalesce(p_admission, '')));
  if clean_admission !~ '^C041-01-[0-9]{4}/[0-9]{4}$' then
    raise exception 'Valid student admission number required.';
  end if;

  clean_path := nullif(trim(coalesce(p_photo_path, '')), '');
  if clean_path is null then
    raise exception 'Profile photo file path is required.';
  end if;

  select photo_path into old_path
  from public.student_profile_photos
  where admission_number = clean_admission;

  insert into public.student_profile_photos (
    admission_number,
    full_name,
    photo_path,
    status,
    rejection_reason,
    rejected_at,
    updated_at
  )
  values (
    clean_admission,
    trim(coalesce(p_full_name, '')),
    clean_path,
    'active',
    null,
    null,
    now()
  )
  on conflict (admission_number) do update set
    full_name = coalesce(nullif(trim(excluded.full_name), ''), public.student_profile_photos.full_name),
    photo_path = excluded.photo_path,
    status = 'active',
    rejection_reason = null,
    rejected_at = null,
    updated_at = now();

  return old_path;
end;
$$;

create or replace function public.admin_list_profile_photos(p_email text, p_admission text)
returns setof public.student_profile_photos
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Only the portal administrator can view all student profile photos.';
  end if;
  return query
  select *
  from public.student_profile_photos
  where status = 'active' and photo_path is not null
  order by updated_at desc;
end;
$$;

create or replace function public.admin_reject_profile_photo(
  p_email text,
  p_admission text,
  p_student_admission text,
  p_reason text default 'Improper or irrelevant profile photo — please upload a clear personal photo.'
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_student text;
  old_path text;
begin
  if not public.is_designated_admin_credentials(p_email, p_admission) then
    raise exception 'Only the portal administrator can remove student profile photos.';
  end if;

  clean_student := upper(trim(coalesce(p_student_admission, '')));
  select photo_path into old_path
  from public.student_profile_photos
  where admission_number = clean_student;

  update public.student_profile_photos
  set
    photo_path = null,
    status = 'rejected',
    rejection_reason = coalesce(nullif(trim(coalesce(p_reason, '')), ''), 'Improper or irrelevant profile photo — please upload a clear personal photo.'),
    rejected_at = now(),
    updated_at = now()
  where admission_number = clean_student;

  return old_path;
end;
$$;

revoke all on function public.portal_get_my_profile_photo(text) from public;
grant execute on function public.portal_get_my_profile_photo(text) to anon, authenticated;
revoke all on function public.upsert_my_profile_photo(text, text, text) from public;
grant execute on function public.upsert_my_profile_photo(text, text, text) to anon, authenticated;
revoke all on function public.admin_list_profile_photos(text, text) from public;
grant execute on function public.admin_list_profile_photos(text, text) to anon, authenticated;
revoke all on function public.admin_reject_profile_photo(text, text, text, text) from public;
grant execute on function public.admin_reject_profile_photo(text, text, text, text) to anon, authenticated;

-- Personal student account details keyed by admission number (phone, hostel/location, bio, etc.).
create table if not exists public.student_accounts (
  admission_number text primary key,
  full_name text not null default '',
  email text not null default '',
  phone_number text not null default '',
  location text not null default '',
  year_of_study text not null default '',
  campus_group text not null default '',
  emergency_contact text not null default '',
  bio text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.student_accounts enable row level security;
grant select on table public.student_accounts to anon, authenticated;

drop policy if exists "anyone reads own student account" on public.student_accounts;
create policy "anyone reads own student account" on public.student_accounts
for select to anon, authenticated using (true);

create or replace function public.portal_get_student_account(p_admission text)
returns setof public.student_accounts
language sql
stable
security definer
set search_path = ''
as $$
  select *
  from public.student_accounts
  where admission_number = upper(trim(coalesce(p_admission, '')))
  limit 1;
$$;

create or replace function public.upsert_student_account(
  p_admission text,
  p_full_name text default '',
  p_email text default '',
  p_phone_number text default '',
  p_location text default '',
  p_year_of_study text default '',
  p_campus_group text default '',
  p_emergency_contact text default '',
  p_bio text default ''
)
returns setof public.student_accounts
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_admission text;
begin
  clean_admission := upper(trim(coalesce(p_admission, '')));
  if clean_admission !~ '^C041-01-[0-9]{4}/[0-9]{4}$' then
    raise exception 'Valid student admission number required.';
  end if;

  insert into public.student_accounts (
    admission_number,
    full_name,
    email,
    phone_number,
    location,
    year_of_study,
    campus_group,
    emergency_contact,
    bio,
    updated_at
  )
  values (
    clean_admission,
    trim(coalesce(p_full_name, '')),
    trim(coalesce(p_email, '')),
    trim(coalesce(p_phone_number, '')),
    trim(coalesce(p_location, '')),
    trim(coalesce(p_year_of_study, '')),
    trim(coalesce(p_campus_group, '')),
    trim(coalesce(p_emergency_contact, '')),
    trim(coalesce(p_bio, '')),
    now()
  )
  on conflict (admission_number) do update set
    full_name = coalesce(nullif(trim(excluded.full_name), ''), public.student_accounts.full_name),
    email = excluded.email,
    phone_number = excluded.phone_number,
    location = excluded.location,
    year_of_study = excluded.year_of_study,
    campus_group = excluded.campus_group,
    emergency_contact = excluded.emergency_contact,
    bio = excluded.bio,
    updated_at = now();

  return query
  select *
  from public.student_accounts
  where admission_number = clean_admission
  limit 1;
end;
$$;

revoke all on function public.portal_get_student_account(text) from public;
grant execute on function public.portal_get_student_account(text) to anon, authenticated;
revoke all on function public.upsert_student_account(text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.upsert_student_account(text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- Allow each student to read only their own usage logs (logins, app opens, material downloads)
-- so the Study Hub learns their study hours, preferred units, and gaps.
create or replace function public.portal_list_my_usage_logs(p_admission text)
returns table (
  id uuid,
  event_type text,
  details text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.event_type, u.details, u.created_at
  from public.usage_logs u
  where upper(trim(u.admission_number)) = upper(trim(coalesce(p_admission, '')))
  order by u.created_at desc
  limit 120;
$$;

revoke all on function public.portal_list_my_usage_logs(text) from public;
grant execute on function public.portal_list_my_usage_logs(text) to anon, authenticated;
