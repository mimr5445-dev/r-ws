-- ترحيل: جداول استوديو السيناريوهات (خرائط، كيانات، سيناريوهات، إعدادات)
-- التطبيق: RW Style Visual Scenario Studio
-- المشروع: rw-style-studio-db (ref: xuwkosqaibqbipjmryfm)
-- ملاحظة: طُبّق هذا الترحيل فعليًا على المشروع عبر Supabase MCP في 2026-12-04.

create table if not exists public.maps (
  id text primary key,
  title text not null default '',
  kind text not null default 'tactical',
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.actors (
  id text primary key,
  label text not null default '',
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.scenarios (
  id text primary key,
  title text not null default '',
  map_id text,
  source text,
  yaml text,
  updated_at bigint not null default 0,
  data jsonb not null,
  modified_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value jsonb,
  updated_at timestamptz not null default now()
);

alter table public.maps enable row level security;
alter table public.actors enable row level security;
alter table public.scenarios enable row level security;
alter table public.settings enable row level security;

-- التطبيق لا يحتوي على تسجيل دخول مستخدمين حاليًا، لذا يُسمح للمفتاح العام (anon) بالقراءة والكتابة.
-- عند إضافة مصادقة لاحقًا، استبدل هذه السياسات بسياسات تعتمد على auth.uid().
create policy "anon_full_access_maps" on public.maps for all to anon using (true) with check (true);
create policy "anon_full_access_actors" on public.actors for all to anon using (true) with check (true);
create policy "anon_full_access_scenarios" on public.scenarios for all to anon using (true) with check (true);
create policy "anon_full_access_settings" on public.settings for all to anon using (true) with check (true);

create index if not exists scenarios_updated_at_idx on public.scenarios (updated_at desc);
create index if not exists maps_title_idx on public.maps (title);