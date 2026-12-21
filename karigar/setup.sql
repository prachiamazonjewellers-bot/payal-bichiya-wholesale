-- ===== कारीगर हिसाब: Supabase SQL Editor में यह पूरा पेस्ट करके "Run" दबाएँ =====
-- दोबारा चलाना भी सुरक्षित है, कुछ नहीं बिगड़ेगा। पायल-बिछिया वाली टेबल को यह नहीं छूता।

-- सारा हिसाब एक ही पंक्ति में (डिज़ाइन, कारीगर, माल दिया, माल जमा, PIN)
create table if not exists kh_state (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  ver bigint not null default 1,
  updated_at timestamptz not null default now()
);
-- पहली बार: ओनर PIN 1111, स्टाफ PIN 2222 (पुराना Backup डालते ही आपके असली PIN आ जाएँगे)
insert into kh_state (id, data) values (1, '{"pins":{"o":"1111","s":"2222"}}'::jsonb)
on conflict (id) do nothing;

-- गलत PIN की गिनती (बार-बार गलत PIN डालने वाले को 15 मिनट रोकने के लिए)
create table if not exists kh_fail (ip text, at timestamptz not null default now());
create index if not exists kh_fail_at on kh_fail (at);

-- टेबल सीधे कोई नहीं पढ़ सकता, सिर्फ़ नीचे के PIN वाले फ़ंक्शन से
alter table kh_state enable row level security;
alter table kh_fail enable row level security;
revoke all on kh_state, kh_fail from anon, authenticated;

create or replace function kh_ok(d jsonb, p text) returns boolean
language sql immutable as $$
  select coalesce(p, '') ~ '^[0-9]{4}$' and (
    d #>> '{pins,o}' = p or d #>> '{pins,s}' = p or exists (
      select 1 from jsonb_array_elements(case when jsonb_typeof(d->'karigars') = 'array' then d->'karigars' else '[]'::jsonb end) k
      where k->>'pn' = p));
$$;

create or replace function kh_ip() returns text
language sql stable as $$
  select coalesce(nullif(split_part(coalesce(current_setting('request.headers', true), '{}')::json->>'x-forwarded-for', ',', 1), ''), '?');
$$;

-- लॉगिन: सही PIN पर पूरा डेटा, गलत पर null
create or replace function kh_login(p text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r kh_state; v_ip text := kh_ip();
begin
  if (select count(*) from kh_fail f where f.ip = v_ip and f.at > now() - interval '15 minutes') >= 8 then
    return jsonb_build_object('locked', true);
  end if;
  select * into r from kh_state where id = 1;
  if r.id is null or not kh_ok(r.data, p) then
    insert into kh_fail (ip) values (v_ip);
    delete from kh_fail where at < now() - interval '1 day';
    return null;
  end if;
  return jsonb_build_object('data', r.data, 'ver', r.ver);
end $$;

-- सेव: ver मेल न खाए (किसी और ने बीच में सेव किया) तो ताज़ा डेटा लौटाता है, ऐप दोनों को मिलाकर फिर सेव करता है
create or replace function kh_save(p text, d jsonb, v bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r kh_state; nv bigint;
begin
  if jsonb_typeof(d) <> 'object' then return jsonb_build_object('denied', true); end if;
  select * into r from kh_state where id = 1 for update;
  if not kh_ok(r.data, p) then return jsonb_build_object('denied', true); end if;
  if r.ver <> v then return jsonb_build_object('conflict', true, 'data', r.data, 'ver', r.ver); end if;
  update kh_state set data = d, ver = ver + 1, updated_at = now() where id = 1 returning ver into nv;
  return jsonb_build_object('ver', nv);
end $$;

-- हल्की जाँच: डेटा बदला या नहीं (-1 = PIN अब मान्य नहीं)
create or replace function kh_ver(p text) returns bigint
language plpgsql security definer set search_path = public as $$
declare r kh_state;
begin
  select * into r from kh_state where id = 1;
  if r.id is null or not kh_ok(r.data, p) then return -1; end if;
  return r.ver;
end $$;

grant usage on schema public to anon, authenticated;
grant execute on function kh_login(text), kh_save(text, jsonb, bigint), kh_ver(text) to anon, authenticated;

-- डिज़ाइन की फ़ोटो (एक फ़ोटो 1 MB तक, ऐप पहले ही छोटी कर देता है)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('karigar', 'karigar', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "karigar photo dekhe" on storage.objects;
drop policy if exists "karigar photo dale" on storage.objects;
create policy "karigar photo dekhe" on storage.objects for select using (bucket_id = 'karigar');
create policy "karigar photo dale" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'karigar' and name like 'd/%');
