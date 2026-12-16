-- =====================================================================
-- SETUP COMPLETO — cria ou ATUALIZA o banco para a versão atual do app.
-- Seguro para rodar quantas vezes quiser (idempotente).
-- Supabase → SQL Editor → cole tudo → Run.
-- =====================================================================
-- =====================================================================
-- Moulis · Assessment de Maturidade de Dados — schema inicial
-- Papéis:
--   admin     → gestora da consultoria: tudo + gestão de usuários
--   consultor → vê e edita todos os clientes
--   cliente   → vê e edita apenas a própria organização
-- Rode no SQL Editor do Supabase (ou `supabase db push`).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Organizações (clientes da consultoria) ----------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  segment text,
  size text,
  city text,
  contact_name text,
  contact_email text,
  status text not null default 'ativo' check (status in ('ativo','pausado','encerrado')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Perfis (1:1 com auth.users) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'cliente' check (role in ('admin','consultor','cliente')),
  organization_id uuid references public.organizations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Assessments ----------
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  scope text,
  respondent text,
  status text not null default 'rascunho' check (status in ('rascunho','em_revisao','concluido')),
  context jsonb not null default '{}'::jsonb,
  answers jsonb not null default '{}'::jsonb,
  evidence jsonb not null default '{}'::jsonb,
  ai_insights jsonb,
  report_notes jsonb not null default '[]'::jsonb,
  score numeric(5,2),
  level smallint check (level between 1 and 5),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists assessments_org_idx on public.assessments(organization_id, updated_at desc);

-- ---------- Glossário de KPIs ----------
create table if not exists public.kpis (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text,
  domain text,
  definition text,
  business_question text,
  formula text,
  numerator text,
  denominator text,
  unit text,
  granularity text,
  frequency text,
  direction text check (direction in ('maior_melhor','menor_melhor','faixa')),
  target text,
  owner text,
  steward text,
  assumptions text,
  exclusions text,
  source_tables text,
  lineage text,
  quality_checks text,
  consumers text,
  status text not null default 'rascunho' check (status in ('rascunho','em_validacao','validado','descontinuado')),
  version text default '1.0',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kpis_org_idx on public.kpis(organization_id);

-- ---------- updated_at automático ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_touch_organizations on public.organizations;
create trigger trg_touch_organizations before update on public.organizations for each row execute function public.touch_updated_at();
drop trigger if exists trg_touch_profiles on public.profiles;
create trigger trg_touch_profiles before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists trg_touch_assessments on public.assessments;
create trigger trg_touch_assessments before update on public.assessments for each row execute function public.touch_updated_at();
drop trigger if exists trg_touch_kpis on public.kpis;
create trigger trg_touch_kpis before update on public.kpis for each row execute function public.touch_updated_at();

-- ---------- Perfil criado automaticamente no signup/convite ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Papel e empresa vêm de app_metadata (só o servidor grava). Nunca de
  -- user_metadata, que qualquer pessoa preenche ao se cadastrar.
  insert into public.profiles (id, email, full_name, role, organization_id)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)),
    case when new.raw_app_meta_data->>'role' in ('admin', 'consultor', 'cliente') then new.raw_app_meta_data->>'role' else 'cliente' end,
    nullif(new.raw_app_meta_data->>'organization_id', '')::uuid
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Helpers de autorização (security definer evita recursão de RLS) ----------
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.my_org() returns uuid
language sql stable security definer set search_path = public as $$
  select organization_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() in ('admin','consultor'), false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

-- Impede que um usuário comum altere o próprio papel/organização.
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- SQL Editor / service role (sem usuário logado) podem tudo.
  if auth.uid() is null then return new; end if;
  if not public.is_admin() and (new.role is distinct from old.role or new.organization_id is distinct from old.organization_id) then
    raise exception 'Somente administradores podem alterar papel ou organização';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_profile on public.profiles;
create trigger trg_guard_profile before update on public.profiles
for each row execute function public.guard_profile_update();

-- ---------- RLS ----------
alter table public.organizations enable row level security;
alter table public.profiles      enable row level security;
alter table public.assessments   enable row level security;
alter table public.kpis          enable row level security;

-- organizations
drop policy if exists org_select on public.organizations;
create policy org_select on public.organizations for select
  using (public.is_staff() or id = public.my_org());
drop policy if exists org_write on public.organizations;
create policy org_write on public.organizations for all
  using (public.is_staff()) with check (public.is_staff());

-- profiles
drop policy if exists prof_select on public.profiles;
create policy prof_select on public.profiles for select
  using (id = auth.uid() or public.is_staff());
drop policy if exists prof_update_self on public.profiles;
create policy prof_update_self on public.profiles for update
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
drop policy if exists prof_admin_delete on public.profiles;
create policy prof_admin_delete on public.profiles for delete using (public.is_admin());

-- tabelas por organização (mesma regra para todas)
drop policy if exists assessments_rw on public.assessments;
create policy assessments_rw on public.assessments for all
  using (public.is_staff() or organization_id = public.my_org())
  with check (public.is_staff() or organization_id = public.my_org());
drop policy if exists kpis_rw on public.kpis;
create policy kpis_rw on public.kpis for all
  using (public.is_staff() or organization_id = public.my_org())
  with check (public.is_staff() or organization_id = public.my_org());

-- ---------- Visão consolidada para o painel da gestora ----------
drop view if exists public.portfolio_overview;
create view public.portfolio_overview with (security_invoker = true) as
select
  o.id, o.name, o.segment, o.size, o.status,
  (select count(*) from public.assessments a where a.organization_id = o.id) as assessments,
  (select a.score from public.assessments a where a.organization_id = o.id order by a.updated_at desc limit 1) as last_score,
  (select a.level from public.assessments a where a.organization_id = o.id order by a.updated_at desc limit 1) as last_level,
  (select a.status from public.assessments a where a.organization_id = o.id order by a.updated_at desc limit 1) as last_status,
  (select max(a.updated_at) from public.assessments a where a.organization_id = o.id) as last_activity,
  (select count(*) from public.kpis k where k.organization_id = o.id) as kpis
from public.organizations o;
-- Primeiro acesso: se ainda não existe nenhum admin, quem chamar vira admin.
-- Depois que existe um admin, a função não faz nada (retorna false).
create or replace function public.claim_first_admin() returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); em text;
begin
  if uid is null then return false; end if;
  if exists (select 1 from public.profiles where role = 'admin') then return false; end if;
  select email into em from auth.users where id = uid;
  insert into public.profiles (id, email, full_name, role)
  values (uid, coalesce(em, ''), split_part(coalesce(em, ''), '@', 1), 'admin')
  on conflict (id) do update set role = 'admin';
  return true;
end $$;

revoke all on function public.claim_first_admin() from public;
grant execute on function public.claim_first_admin() to authenticated;

-- ---------- Atualização de bancos criados com versões anteriores ----------
alter table public.organizations add column if not exists segment text;
alter table public.organizations add column if not exists size text;
alter table public.organizations add column if not exists city text;
alter table public.organizations add column if not exists contact_name text;
alter table public.organizations add column if not exists contact_email text;
alter table public.organizations add column if not exists notes text;
alter table public.organizations add column if not exists updated_at timestamptz not null default now();

alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists organization_id uuid references public.organizations(id) on delete set null;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

alter table public.assessments add column if not exists scope text;
alter table public.assessments add column if not exists respondent text;
alter table public.assessments add column if not exists context jsonb not null default '{}'::jsonb;
alter table public.assessments add column if not exists answers jsonb not null default '{}'::jsonb;
alter table public.assessments add column if not exists evidence jsonb not null default '{}'::jsonb;
alter table public.assessments add column if not exists ai_insights jsonb;
alter table public.assessments add column if not exists report_notes jsonb not null default '[]'::jsonb;
alter table public.assessments add column if not exists score numeric(5,2);
alter table public.assessments add column if not exists level smallint;
alter table public.assessments add column if not exists updated_at timestamptz not null default now();

alter table public.kpis add column if not exists business_question text;
alter table public.kpis add column if not exists numerator text;
alter table public.kpis add column if not exists denominator text;
alter table public.kpis add column if not exists direction text;
alter table public.kpis add column if not exists target text;
alter table public.kpis add column if not exists exclusions text;
alter table public.kpis add column if not exists lineage text;
alter table public.kpis add column if not exists quality_checks text;
alter table public.kpis add column if not exists consumers text;
alter table public.kpis add column if not exists version text default '1.0';
alter table public.kpis add column if not exists notes text;
alter table public.kpis add column if not exists updated_at timestamptz not null default now();

-- ---------- Histórico de conversas e Prioridades ----------
create table if not exists public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null default 'Conversa',
  messages jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chat_threads_org_idx on public.chat_threads(organization_id, updated_at desc);

create table if not exists public.priorities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  question text,
  answer text not null,
  status text not null default 'aberta' check (status in ('aberta','em_andamento','concluida')),
  thread_id uuid references public.chat_threads(id) on delete set null,
  message_id text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists priorities_org_idx on public.priorities(organization_id, updated_at desc);

drop trigger if exists trg_touch_chat_threads on public.chat_threads;
create trigger trg_touch_chat_threads before update on public.chat_threads for each row execute function public.touch_updated_at();
drop trigger if exists trg_touch_priorities on public.priorities;
create trigger trg_touch_priorities before update on public.priorities for each row execute function public.touch_updated_at();

alter table public.chat_threads enable row level security;
drop policy if exists chat_threads_rw on public.chat_threads;
create policy chat_threads_rw on public.chat_threads for all
  using (public.is_staff() or organization_id = public.my_org())
  with check (public.is_staff() or organization_id = public.my_org());

alter table public.priorities enable row level security;
drop policy if exists priorities_rw on public.priorities;
create policy priorities_rw on public.priorities for all
  using (public.is_staff() or organization_id = public.my_org())
  with check (public.is_staff() or organization_id = public.my_org());

-- ---------- Priorização das áreas e steward do diagnóstico ----------

create table if not exists public.impact_maps (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  areas jsonb not null default '{}'::jsonb,
  manual_order jsonb,
  justifications jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists impact_maps_org_uidx on public.impact_maps(organization_id);

create table if not exists public.steward_reviews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  role text,
  area text,
  answers jsonb not null default '{}'::jsonb,
  notes text,
  chosen boolean not null default false,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists steward_reviews_org_idx on public.steward_reviews(organization_id, updated_at desc);

drop trigger if exists trg_touch_impact_maps on public.impact_maps;
create trigger trg_touch_impact_maps before update on public.impact_maps for each row execute function public.touch_updated_at();
drop trigger if exists trg_touch_steward_reviews on public.steward_reviews;
create trigger trg_touch_steward_reviews before update on public.steward_reviews for each row execute function public.touch_updated_at();

alter table public.impact_maps enable row level security;
drop policy if exists impact_maps_rw on public.impact_maps;
create policy impact_maps_rw on public.impact_maps for all
  using (public.is_staff() or organization_id = public.my_org())
  with check (public.is_staff() or organization_id = public.my_org());

alter table public.steward_reviews enable row level security;
drop policy if exists steward_reviews_staff on public.steward_reviews;
create policy steward_reviews_staff on public.steward_reviews for all
  using (public.is_staff())
  with check (public.is_staff());

grant select, insert, update, delete on public.impact_maps, public.steward_reviews to authenticated;

-- ---------- 2) Códigos de acesso ----------
create table if not exists public.access_codes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null,
  label text,
  role text not null default 'cliente' check (role in ('cliente')),
  max_uses integer check (max_uses is null or max_uses > 0),
  uses integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists access_codes_code_uidx on public.access_codes(code);
create index if not exists access_codes_org_idx on public.access_codes(organization_id, created_at desc);

drop trigger if exists trg_touch_access_codes on public.access_codes;
create trigger trg_touch_access_codes before update on public.access_codes for each row execute function public.touch_updated_at();

alter table public.access_codes enable row level security;
drop policy if exists access_codes_staff on public.access_codes;
create policy access_codes_staff on public.access_codes for all
  using (public.is_staff())
  with check (public.is_staff());
grant select, insert, update, delete on public.access_codes to authenticated;

-- Reserva um uso do código (só o servidor chama). Devolve a empresa, ou nada se o código não vale.
create or replace function public.claim_access_code(p_code text) returns uuid
language sql security definer set search_path = public as $$
  update public.access_codes
     set uses = uses + 1
   where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'))
     and active
     and (expires_at is null or expires_at > now())
     and (max_uses is null or uses < max_uses)
  returning organization_id
$$;

-- Devolve o uso reservado quando o cadastro falha depois da reserva.
create or replace function public.release_access_code(p_code text) returns void
language sql security definer set search_path = public as $$
  update public.access_codes
     set uses = greatest(uses - 1, 0)
   where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'))
$$;

revoke execute on function public.claim_access_code(text) from public, anon, authenticated;
revoke execute on function public.release_access_code(text) from public, anon, authenticated;
grant execute on function public.claim_access_code(text) to service_role;
grant execute on function public.release_access_code(text) to service_role;

-- Perfis para usuários criados antes do trigger existir.
insert into public.profiles (id, email, full_name)
select u.id, u.email, split_part(u.email, '@', 1) from auth.users u
on conflict (id) do nothing;

-- Recarrega o cache de esquema da API (evita "column not found in schema cache").
notify pgrst, 'reload schema';

-- ---------- Depois de rodar: torne-se admin (troque o e-mail) ----------
-- update public.profiles set role = 'admin' where email = 'seu@email.com';
