-- Daily Look streak: one live camera photo per day, saved privately to the user's profile.
create table if not exists public.daily_looks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  -- The user's local calendar day the photo was taken (YYYY-MM-DD).
  look_date   date not null,
  path        text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, look_date)
);
create index if not exists daily_looks_user_idx on public.daily_looks (user_id, look_date desc);

alter table public.daily_looks enable row level security;
drop policy if exists "owner access" on public.daily_looks;
create policy "owner access" on public.daily_looks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Private bucket: selfies are only readable by their owner (served through short-lived signed URLs).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('daily-looks', 'daily-looks', false, 8388608, array['image/jpeg','image/webp'])
on conflict (id) do update set public = false;

drop policy if exists "daily looks read own" on storage.objects;
create policy "daily looks read own" on storage.objects
  for select using (bucket_id = 'daily-looks' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "daily looks write own" on storage.objects;
create policy "daily looks write own" on storage.objects
  for insert with check (bucket_id = 'daily-looks' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "daily looks delete own" on storage.objects;
create policy "daily looks delete own" on storage.objects
  for delete using (bucket_id = 'daily-looks' and (storage.foldername(name))[1] = auth.uid()::text);
