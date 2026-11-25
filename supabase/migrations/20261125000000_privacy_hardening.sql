-- Privacy hardening — safe to run on a live project: changes policies only, never touches data.
--
-- Before: anyone (even signed-out visitors) could LIST every file in the public "wardrobe" bucket,
-- i.e. discover other users' clothing photos. Photos are still served by their unguessable public URL
-- (public buckets don't need a SELECT policy for that), so existing images keep working —
-- but listing/searching the bucket is now limited to each user's own folder.
drop policy if exists "wardrobe read" on storage.objects;
drop policy if exists "wardrobe read own" on storage.objects;
create policy "wardrobe read own" on storage.objects
  for select using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = auth.uid()::text);

-- Belt and braces: make sure row-level security is on for every user table
-- (each already has an owner-only policy from the initial migration).
alter table public.profiles           enable row level security;
alter table public.settings           enable row level security;
alter table public.clothes            enable row level security;
alter table public.outfits            enable row level security;
alter table public.outfit_items       enable row level security;
alter table public.outfit_schedules   enable row level security;
alter table public.favorites          enable row level security;
alter table public.notifications      enable row level security;
alter table public.ai_recommendations enable row level security;
alter table public.inspiration_boards enable row level security;
alter table public.chat_history       enable row level security;
