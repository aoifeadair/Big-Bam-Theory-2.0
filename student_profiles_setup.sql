create table if not exists public.student_profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    display_name text not null check (char_length(trim(display_name)) between 2 and 60),
    age integer not null check (age between 18 and 100),
    course text not null default '' check (char_length(course) <= 100),
    interests text not null default '' check (char_length(interests) <= 200),
    bio text not null default '' check (char_length(bio) <= 500),
    updated_at timestamptz not null default now()
);

alter table public.student_profiles enable row level security;

revoke all on public.student_profiles from anon;
grant select, insert, update on public.student_profiles to authenticated;

drop policy if exists "Students can view their own profile" on public.student_profiles;
create policy "Students can view their own profile"
on public.student_profiles for select to authenticated
using (id = (select auth.uid()));

drop policy if exists "ATU students can create their own profile" on public.student_profiles;
create policy "ATU students can create their own profile"
on public.student_profiles for insert to authenticated
with check (
    id = (select auth.uid())
    and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
);

drop policy if exists "ATU students can update their own profile" on public.student_profiles;
create policy "ATU students can update their own profile"
on public.student_profiles for update to authenticated
using (id = (select auth.uid()))
with check (
    id = (select auth.uid())
    and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
);
