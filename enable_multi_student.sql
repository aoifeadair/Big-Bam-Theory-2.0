-- X's & O's: multi-student discovery migration
-- Run once in Supabase Dashboard -> SQL Editor, on the same project the app uses.
-- Existing rows, accounts and Likes/Passes are kept.
-- For privacy, EXISTING profiles start private until their owners opt in again.

create table if not exists public.student_profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    display_name text not null,
    age integer not null check (age between 18 and 100),
    course text not null default '',
    interests text not null default '',
    bio text not null default '',
    updated_at timestamptz not null default now()
);
alter table public.student_profiles
  add column if not exists is_visible boolean not null default false;
alter table public.student_profiles enable row level security;
revoke all on table public.student_profiles from anon;
grant select, insert, update on table public.student_profiles to authenticated;

drop policy if exists "Students can view their own profile" on public.student_profiles;
drop policy if exists "Verified ATU students discover profiles" on public.student_profiles;
drop policy if exists "XOS read own or published profiles" on public.student_profiles;
drop policy if exists "XOS read visibility guard" on public.student_profiles;

create policy "XOS read own or published profiles"
on public.student_profiles for select to authenticated
using (
    id = (select auth.uid())
    or (
        is_visible is true
        and age >= 18
        and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
    )
);

-- Restrictive policies are combined with other policies using AND, so older
-- broad SELECT policies cannot accidentally expose private profiles.
create policy "XOS read visibility guard"
on public.student_profiles as restrictive for select to authenticated
using (
    id = (select auth.uid())
    or (
        is_visible is true
        and age >= 18
        and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
    )
);

drop policy if exists "ATU students can create their own profile" on public.student_profiles;
create policy "ATU students can create their own profile"
on public.student_profiles for insert to authenticated
with check (
    id = (select auth.uid())
    and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
    and age >= 18
);

drop policy if exists "ATU students can update their own profile" on public.student_profiles;
create policy "ATU students can update their own profile"
on public.student_profiles for update to authenticated
using (id = (select auth.uid()))
with check (
    id = (select auth.uid())
    and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
    and age >= 18
);

create table if not exists public.profile_actions (
    actor_id uuid not null references auth.users(id) on delete cascade,
    target_id uuid not null references public.student_profiles(id) on delete cascade,
    decision text not null check (decision in ('like','pass')),
    created_at timestamptz not null default now(),
    primary key (actor_id, target_id),
    constraint no_self_action check (actor_id <> target_id)
);
alter table public.profile_actions enable row level security;
revoke all on table public.profile_actions from anon;
grant select, insert, update on table public.profile_actions to authenticated;

drop policy if exists "Read own profile decisions" on public.profile_actions;
create policy "Read own profile decisions" on public.profile_actions
for select to authenticated using (actor_id = (select auth.uid()));

drop policy if exists "Create own profile decisions" on public.profile_actions;
create policy "Create own profile decisions" on public.profile_actions
for insert to authenticated
with check (
    actor_id = (select auth.uid())
    and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
);

drop policy if exists "Update own profile decisions" on public.profile_actions;
create policy "Update own profile decisions" on public.profile_actions
for update to authenticated using (actor_id = (select auth.uid()))
with check (
    actor_id = (select auth.uid())
    and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
);

create index if not exists profile_actions_target_actor_idx
on public.profile_actions (target_id, actor_id);

-- Replaces the existing mutual-match function to respect unpublished profiles.
create or replace function public.get_my_matches()
returns table (
    match_id uuid,
    display_name text,
    age integer,
    course text,
    interests text,
    bio text,
    matched_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
    select outgoing.target_id, p.display_name, p.age, p.course,
           p.interests, p.bio,
           greatest(outgoing.created_at, incoming.created_at)
    from public.profile_actions as outgoing
    join public.profile_actions as incoming
      on incoming.actor_id = outgoing.target_id
     and incoming.target_id = outgoing.actor_id
     and incoming.decision = 'like'
    join public.student_profiles as p on p.id = outgoing.target_id
    join auth.users as other_student on other_student.id = outgoing.target_id
    where outgoing.actor_id = (select auth.uid())
      and outgoing.decision = 'like'
      and outgoing.actor_id <> outgoing.target_id
      and p.age >= 18 and p.is_visible is true
      and other_student.email_confirmed_at is not null
      and lower(other_student.email) ~ '^g[0-9]{8}@atu[.]ie$'
      and coalesce(lower((select auth.jwt() ->> 'email')), '')
          ~ '^g[0-9]{8}@atu[.]ie$'
    order by 7 desc;
$$;
revoke all on function public.get_my_matches() from public, anon;
grant execute on function public.get_my_matches() to authenticated;

-- Check totals as an administrator in SQL Editor. The app can only read
-- published profiles that its logged-in users are permitted to see.
select count(*) as total_profiles,
       count(*) filter (where is_visible) as visible_profiles
from public.student_profiles;
