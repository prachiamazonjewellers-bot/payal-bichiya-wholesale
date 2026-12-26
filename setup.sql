-- ===== Supabase SQL Editor में यह पूरा पेस्ट करके "Run" दबाएँ =====
-- दोबारा चलाना भी सुरक्षित है, कुछ नहीं बिगड़ेगा।

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('payal','bichiya','kandora','bracelet','chudi','chain','micro_ms','micro_km','chalu_ms','chalu_km')),
  code text not null,
  title text,
  rate_kg numeric,     -- किलो का रेट
  rate_pair numeric,   -- जोड़ी का रेट
  description text,
  media jsonb not null default '[]'::jsonb,
  in_stock boolean not null default true,
  is_new boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists settings (
  id int primary key default 1,
  data jsonb not null default '{}'::jsonb
);
insert into settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- सिर्फ़ इन ईमेल वाले लोग फ़ोटो डाल/बदल सकते हैं
create table if not exists admins (email text primary key);
alter table admins enable row level security;

create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

alter table products enable row level security;
alter table settings enable row level security;

drop policy if exists "sab dekh sakte" on products;
drop policy if exists "admin badle" on products;
drop policy if exists "sab dekh sakte" on settings;
drop policy if exists "admin badle" on settings;
create policy "sab dekh sakte" on products for select using (true);
create policy "admin badle" on products for all to authenticated using (is_admin()) with check (is_admin());
create policy "sab dekh sakte" on settings for select using (true);
create policy "admin badle" on settings for all to authenticated using (is_admin()) with check (is_admin());

-- वेबसाइट को पढ़ने/लिखने की इजाज़त (नए Supabase प्रोजेक्ट में ज़रूरी)
grant usage on schema public to anon, authenticated;
grant select on products, settings to anon, authenticated;
grant insert, update, delete on products, settings to authenticated;
grant execute on function is_admin() to anon, authenticated;

-- फ़ोटो रखने की जगह (एक फ़ाइल 5 MB तक; वेबसाइट फ़ोटो को पहले ही छोटा कर देती है)
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 5242880)
on conflict (id) do nothing;

drop policy if exists "media sab dekhe" on storage.objects;
drop policy if exists "media admin dale" on storage.objects;
drop policy if exists "media admin hataye" on storage.objects;
create policy "media sab dekhe" on storage.objects for select using (bucket_id = 'media');
create policy "media admin dale" on storage.objects for insert to authenticated with check (bucket_id = 'media' and is_admin());
create policy "media admin hataye" on storage.objects for delete to authenticated using (bucket_id = 'media' and is_admin());

-- एडमिन का लॉगिन ईमेल (असली ईमेल की ज़रूरत नहीं, Authentication में यही यूज़र बनाना है)
insert into admins (email) values ('admin@payal-bichiya.in') on conflict do nothing;
