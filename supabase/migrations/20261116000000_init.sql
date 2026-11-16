-- =====================================================================
-- RR Closet — initial schema
-- Tables: profiles, settings, categories, clothes, outfits, outfit_items,
--         outfit_schedules, favorites, notifications, ai_recommendations,
--         inspiration_boards, chat_history
-- Every user-owned table is protected by Row Level Security.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
do $$ begin
  create type public.category_group as enum
    ('tops','outerwear','bottoms','dresses','shoes','accessories','beauty','other','custom');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.season as enum ('spring','summer','autumn','winter','all');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pattern as enum ('solid','striped','checked','floral','printed','textured');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  display_name     text not null default '',
  avatar_url       text,
  preferred_styles text[] not null default '{}',
  city             text,
  latitude         double precision,
  longitude        double precision,
  currency         text not null default 'USD',
  onboarded        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- settings
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  temperature_unit  text not null default 'c' check (temperature_unit in ('c','f')),
  reduce_motion     boolean not null default false,
  notifications     boolean not null default true,
  hemisphere        text not null default 'north' check (hemisphere in ('north','south')),
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- categories  (system rows have user_id = null; custom rows belong to a user)
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  slug        text not null,
  label       text not null,
  group_key   public.category_group not null,
  slot        text not null default 'other',
  formality   smallint not null default 3 check (formality between 1 and 5),
  warmth      smallint not null default 1 check (warmth between 0 and 5),
  created_at  timestamptz not null default now()
);
create unique index if not exists categories_slug_owner_idx
  on public.categories (coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), slug);

-- ---------------------------------------------------------------------
-- clothes
-- ---------------------------------------------------------------------
create table if not exists public.clothes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  name           text not null,
  group_key      public.category_group not null,
  category       text not null,
  images         text[] not null default '{}',
  colors         text[] not null default '{}',
  primary_color  text not null default '#C9CED6',
  pattern        public.pattern not null default 'solid',
  tags           text[] not null default '{}',
  seasons        public.season[] not null default '{all}',
  styles         text[] not null default '{}',
  brand          text,
  price          numeric(12,2) check (price is null or price >= 0),
  notes          text,
  is_favorite    boolean not null default false,
  wear_count     integer not null default 0 check (wear_count >= 0),
  last_worn_at   timestamptz,
  purchase_date  date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists clothes_user_idx on public.clothes (user_id, created_at desc);
create index if not exists clothes_user_group_idx on public.clothes (user_id, group_key);
create index if not exists clothes_tags_idx on public.clothes using gin (tags);

-- ---------------------------------------------------------------------
-- outfits & outfit_items
-- ---------------------------------------------------------------------
create table if not exists public.outfits (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  occasion     text,
  style        text,
  score        smallint check (score between 0 and 100),
  notes        text,
  is_favorite  boolean not null default false,
  is_public    boolean not null default false,
  share_token  text unique,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists outfits_user_idx on public.outfits (user_id, created_at desc);

create table if not exists public.outfit_items (
  outfit_id  uuid not null references public.outfits(id) on delete cascade,
  item_id    uuid not null references public.clothes(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  position   smallint not null default 0,
  primary key (outfit_id, item_id)
);
create index if not exists outfit_items_item_idx on public.outfit_items (item_id);

-- ---------------------------------------------------------------------
-- outfit_schedules
-- ---------------------------------------------------------------------
create table if not exists public.outfit_schedules (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  outfit_id   uuid not null references public.outfits(id) on delete cascade,
  date        date not null,
  note        text,
  created_at  timestamptz not null default now(),
  unique (user_id, date)
);

-- ---------------------------------------------------------------------
-- favorites  (generic: inspiration looks, external looks…)
-- ---------------------------------------------------------------------
create table if not exists public.favorites (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  entity_type  text not null check (entity_type in ('inspiration','outfit','item')),
  entity_id    text not null,
  created_at   timestamptz not null default now(),
  unique (user_id, entity_type, entity_id)
);

-- ---------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null default 'info',
  title       text not null,
  body        text,
  href        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- ai_recommendations
-- ---------------------------------------------------------------------
create table if not exists public.ai_recommendations (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null,              -- ootd | smart-match | occasion | chat
  context     jsonb not null default '{}',
  item_ids    uuid[] not null default '{}',
  score       smallint,
  reasons     text[] not null default '{}',
  accepted    boolean,
  created_at  timestamptz not null default now()
);
create index if not exists ai_recs_user_idx on public.ai_recommendations (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- inspiration_boards (moodboards)
-- ---------------------------------------------------------------------
create table if not exists public.inspiration_boards (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  description  text,
  inspo_ids    text[] not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- chat_history
-- ---------------------------------------------------------------------
create table if not exists public.chat_history (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null check (role in ('user','assistant')),
  content     text not null,
  payload     jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists chat_user_idx on public.chat_history (user_id, created_at);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();
drop trigger if exists clothes_touch on public.clothes;
create trigger clothes_touch before update on public.clothes
  for each row execute function public.touch_updated_at();
drop trigger if exists outfits_touch on public.outfits;
create trigger outfits_touch before update on public.outfits
  for each row execute function public.touch_updated_at();
drop trigger if exists boards_touch on public.inspiration_boards;
create trigger boards_touch before update on public.inspiration_boards
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- New user bootstrap: profile + settings + welcome notification
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;

  insert into public.settings (user_id) values (new.id) on conflict (user_id) do nothing;

  insert into public.notifications (user_id, kind, title, body, href)
  values (new.id, 'welcome', 'Welcome to RR Closet',
          'Add your first pieces and let your AI stylist compose your looks.', '/wardrobe');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Atomic "wear" logging
-- ---------------------------------------------------------------------
create or replace function public.log_wear(item_ids uuid[])
returns void language sql security invoker as $$
  update public.clothes
     set wear_count = wear_count + 1,
         last_worn_at = now()
   where id = any(item_ids) and user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- Public outfit sharing (read-only, by token)
-- ---------------------------------------------------------------------
create or replace function public.get_shared_outfit(token text)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object(
    'name', o.name, 'occasion', o.occasion, 'style', o.style, 'score', o.score,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', c.name, 'category', c.category, 'group', c.group_key,
        'color', c.primary_color, 'pattern', c.pattern, 'brand', c.brand,
        'image', c.images[1]) order by oi.position)
      from public.outfit_items oi join public.clothes c on c.id = oi.item_id
      where oi.outfit_id = o.id), '[]'::jsonb))
  from public.outfits o
  where o.share_token = token and o.is_public = true;
$$;
grant execute on function public.get_shared_outfit(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.settings           enable row level security;
alter table public.categories         enable row level security;
alter table public.clothes            enable row level security;
alter table public.outfits            enable row level security;
alter table public.outfit_items       enable row level security;
alter table public.outfit_schedules   enable row level security;
alter table public.favorites          enable row level security;
alter table public.notifications      enable row level security;
alter table public.ai_recommendations enable row level security;
alter table public.inspiration_boards enable row level security;
alter table public.chat_history       enable row level security;

-- profiles: id is the owner
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- categories: everyone reads system rows, owners manage their custom rows
drop policy if exists "read categories" on public.categories;
create policy "read categories" on public.categories
  for select using (user_id is null or user_id = auth.uid());
drop policy if exists "manage own categories" on public.categories;
create policy "manage own categories" on public.categories
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- generic owner policies for everything keyed by user_id
do $$
declare t text;
begin
  foreach t in array array['settings','clothes','outfits','outfit_items','outfit_schedules',
                           'favorites','notifications','ai_recommendations',
                           'inspiration_boards','chat_history']
  loop
    execute format('drop policy if exists "owner access" on public.%I', t);
    execute format(
      'create policy "owner access" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Storage bucket for wardrobe photos  (path: <user_id>/<file>)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wardrobe', 'wardrobe', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "wardrobe read" on storage.objects;
create policy "wardrobe read" on storage.objects
  for select using (bucket_id = 'wardrobe');
drop policy if exists "wardrobe write own" on storage.objects;
create policy "wardrobe write own" on storage.objects
  for insert with check (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "wardrobe update own" on storage.objects;
create policy "wardrobe update own" on storage.objects
  for update using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "wardrobe delete own" on storage.objects;
create policy "wardrobe delete own" on storage.objects
  for delete using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- System categories
-- ---------------------------------------------------------------------
insert into public.categories (user_id, slug, label, group_key, slot, formality, warmth) values
  (null,'shirts','Shirts','tops','top',4,1),
  (null,'t-shirts','T-Shirts','tops','top',2,1),
  (null,'blouses','Blouses','tops','top',4,1),
  (null,'sweaters','Sweaters','tops','top',3,3),
  (null,'hoodies','Hoodies','tops','top',1,3),
  (null,'tank-tops','Tank Tops','tops','top',2,0),
  (null,'blazers','Blazers','outerwear','outer',5,2),
  (null,'jackets','Jackets','outerwear','outer',3,3),
  (null,'coats','Coats','outerwear','outer',4,5),
  (null,'cardigans','Cardigans','outerwear','outer',3,2),
  (null,'jeans','Jeans','bottoms','bottom',2,2),
  (null,'trousers','Trousers','bottoms','bottom',4,2),
  (null,'leggings','Leggings','bottoms','bottom',1,1),
  (null,'skirts','Skirts','bottoms','bottom',3,1),
  (null,'shorts','Shorts','bottoms','bottom',1,0),
  (null,'dresses','Dresses','dresses','dress',4,1),
  (null,'sneakers','Sneakers','shoes','shoes',2,1),
  (null,'heels','Heels','shoes','shoes',5,0),
  (null,'boots','Boots','shoes','shoes',3,2),
  (null,'flats','Flats','shoes','shoes',3,0),
  (null,'sandals','Sandals','shoes','shoes',2,0),
  (null,'bags','Bags','accessories','bag',3,0),
  (null,'watches','Watches','accessories','watch',4,0),
  (null,'jewelry','Jewelry','accessories','jewelry',4,0),
  (null,'necklaces','Necklaces','accessories','jewelry',4,0),
  (null,'rings','Rings','accessories','jewelry',4,0),
  (null,'earrings','Earrings','accessories','jewelry',4,0),
  (null,'bracelets','Bracelets','accessories','jewelry',3,0),
  (null,'belts','Belts','accessories','belt',3,0),
  (null,'scarves','Scarves','accessories','scarf',3,2),
  (null,'sunglasses','Sunglasses','accessories','eyewear',3,0),
  (null,'perfumes','Perfumes','beauty','fragrance',3,0),
  (null,'socks','Socks','other','other',1,1),
  (null,'sleepwear','Sleepwear','other','other',1,1),
  (null,'sportswear','Sportswear','other','other',1,1),
  (null,'swimwear','Swimwear','other','other',1,0)
on conflict do nothing;
