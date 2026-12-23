-- Run once in the Supabase SQL Editor. Re-running is safe for these objects.
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 10000),
  kind text not null default 'task' check (kind in ('task', 'note')),
  done boolean not null default false,
  day date not null default current_date,
  created_at timestamptz not null default now()
);
create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 500),
  url text not null check (url ~* '^https?://'),
  category text not null,
  created_at timestamptz not null default now()
);
create index if not exists notes_user_day_idx on public.notes(user_id, day);
create index if not exists links_user_category_idx on public.links(user_id, category);
alter table public.notes enable row level security;
alter table public.links enable row level security;

-- Only an authenticated owner can access their rows, including through the browser SDK.
drop policy if exists "Own notes" on public.notes;
create policy "Own notes" on public.notes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Own links" on public.links;
create policy "Own links" on public.links for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.notes, public.links to authenticated;
revoke all on public.notes, public.links from anon;

-- Statements are private, restricted to PDF, and limited to 20 MB per file.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('statements', 'statements', false, 20971520, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 20971520,
  allowed_mime_types = array['application/pdf'];
drop policy if exists "Read own statements" on storage.objects;
create policy "Read own statements" on storage.objects for select to authenticated
  using (bucket_id = 'statements' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Upload own statements" on storage.objects;
create policy "Upload own statements" on storage.objects for insert to authenticated
  with check (bucket_id = 'statements' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Delete own statements" on storage.objects;
create policy "Delete own statements" on storage.objects for delete to authenticated
  using (bucket_id = 'statements' and (storage.foldername(name))[1] = (select auth.uid())::text);
