-- Hijab styling support: system categories for hijabs and abayas.
-- (The per-user "wears hijab" preference lives in auth user metadata: wears_hijab.)
insert into public.categories (user_id, slug, label, group_key, slot, formality, warmth) values
  (null, 'hijabs', 'Hijabs', 'accessories', 'hijab', 3, 1),
  (null, 'abayas', 'Abayas', 'outerwear', 'outer', 4, 2)
on conflict do nothing;
