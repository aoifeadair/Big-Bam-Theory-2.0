-- X's & O's: private profile photo storage, for verified ATU students.
-- Run AFTER enable_multi_student.sql in the SAME Supabase project.
-- New photos are private until an authorised user requests a 5-minute signed URL.
-- Idempotent: existing accounts, profile details and photos remain intact.

alter table public.student_profiles
  add column if not exists avatar_path text;

-- Keep every stored avatar reference within the profile owner's folder.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'xos_avatar_owned_check'
      and conrelid = 'public.student_profiles'::regclass
  ) then
    alter table public.student_profiles
      add constraint xos_avatar_owned_check
      check (avatar_path is null or avatar_path like id::text || '/%');
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('xos-profile-photos', 'xos-profile-photos', false, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- Owners can manage only their own UUID-prefixed images.
-- Visible profiles can have their CURRENT photo read by other ATU students.
-- Invisible profiles' photos are not accessible to other students via new signed URLs.
drop policy if exists "XOS profile photos SELECT" on storage.objects;
create policy "XOS profile photos SELECT" on storage.objects
for select to authenticated using (
  bucket_id = 'xos-profile-photos' and (
    name like (select auth.uid())::text || '/%'
    or (
      coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
      and exists (
        select 1 from public.student_profiles p
        where p.id::text = split_part(storage.objects.name, '/', 1)
          and p.is_visible is true and p.age >= 18
          and p.avatar_path = storage.objects.name
      )
    )
  )
);

drop policy if exists "XOS profile photos INSERT" on storage.objects;
create policy "XOS profile photos INSERT" on storage.objects
for insert to authenticated with check (
  bucket_id = 'xos-profile-photos'
  and split_part(name, '/', 1) = (select auth.uid())::text
  and name ~ '/avatar-[0-9]+[.](jpg|png|webp)$'
  and coalesce(lower((select auth.jwt() ->> 'email')), '') ~ '^g[0-9]{8}@atu[.]ie$'
);

drop policy if exists "XOS profile photos UPDATE" on storage.objects;
create policy "XOS profile photos UPDATE" on storage.objects
for update to authenticated
using (
  bucket_id = 'xos-profile-photos'
  and split_part(name, '/', 1) = (select auth.uid())::text
)
with check (
  bucket_id = 'xos-profile-photos'
  and split_part(name, '/', 1) = (select auth.uid())::text
);

drop policy if exists "XOS profile photos DELETE" on storage.objects;
create policy "XOS profile photos DELETE" on storage.objects
for delete to authenticated using (
  bucket_id = 'xos-profile-photos'
  and split_part(name, '/', 1) = (select auth.uid())::text
);

-- Admin-only check in SQL Editor:
select count(*) as profiles_with_photo from public.student_profiles where avatar_path is not null;
