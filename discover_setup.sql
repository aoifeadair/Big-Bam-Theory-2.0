alter table public.student_profiles enable row level security;

grant select on public.student_profiles to authenticated;

drop policy if exists "Verified ATU students discover profiles" on public.student_profiles;
create policy "Verified ATU students discover profiles"
on public.student_profiles
for select
to authenticated
using (
    coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
    and age >= 18
);

create table if not exists public.profile_actions (
    actor_id uuid not null references auth.users(id) on delete cascade,
    target_id uuid not null references public.student_profiles(id) on delete cascade,
    decision text not null check (decision in ('like', 'pass')),
    created_at timestamptz not null default now(),
    primary key (actor_id, target_id),
    constraint no_self_action check (actor_id <> target_id)
);

alter table public.profile_actions enable row level security;

revoke all on public.profile_actions from anon;
grant select, insert, update on public.profile_actions to authenticated;

drop policy if exists "Read own profile decisions" on public.profile_actions;
create policy "Read own profile decisions"
on public.profile_actions
for select
to authenticated
using (actor_id = (select auth.uid()));

drop policy if exists "Create own profile decisions" on public.profile_actions;
create policy "Create own profile decisions"
on public.profile_actions
for insert
to authenticated
with check (
    actor_id = (select auth.uid())
    and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
);

drop policy if exists "Update own profile decisions" on public.profile_actions;
create policy "Update own profile decisions"
on public.profile_actions
for update
to authenticated
using (actor_id = (select auth.uid()))
with check (
    actor_id = (select auth.uid())
    and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
);
