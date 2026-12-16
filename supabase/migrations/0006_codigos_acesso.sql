-- =====================================================================
-- Códigos de acesso por empresa + correção de segurança no cadastro.
--
-- 1) SEGURANÇA: papel e empresa do perfil deixam de vir de user_metadata,
--    que qualquer pessoa preenche ao se cadastrar (signUp com a chave
--    pública). Passam a vir de app_metadata, que só o servidor grava.
-- 2) access_codes: a equipe Moulis gera um código por empresa; a pessoa
--    informa o código, nome, e-mail e senha e entra já vinculada à empresa.
--    O resgate é feito pelo servidor (/api/join) com a service role.
-- Pode rodar mais de uma vez.
-- =====================================================================

-- ---------- 1) Perfil criado a partir de app_metadata ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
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

notify pgrst, 'reload schema';
