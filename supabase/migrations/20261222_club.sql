-- Club de lavidadeuncreativo: cuentas (Supabase Auth), suscripciones (Mercado Pago) y exportaciones.
-- Solo el servidor (llave de servicio, desde las funciones de Vercel) escribe en estas tablas.
-- Cada persona puede leer únicamente sus propias filas.

create table if not exists public.suscripciones (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null check (plan in ('club', 'anual', 'fundador')),
  estado text not null default 'pending' check (estado in ('pending', 'authorized', 'paused', 'cancelled')),
  mp_preapproval_id text unique,
  proximo_cobro timestamptz,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists public.exportaciones (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  herramienta text not null check (herramienta in ('sintetiko', 'codedaw')),
  completa boolean not null,
  creado timestamptz not null default now()
);
create index if not exists exportaciones_user_mes on public.exportaciones (user_id, creado);

alter table public.suscripciones enable row level security;
alter table public.exportaciones enable row level security;
drop policy if exists "ver mi suscripcion" on public.suscripciones;
create policy "ver mi suscripcion" on public.suscripciones for select to authenticated using (user_id = auth.uid());
drop policy if exists "ver mis exportaciones" on public.exportaciones;
create policy "ver mis exportaciones" on public.exportaciones for select to authenticated using (user_id = auth.uid());

-- Decide si una exportación sale completa y la registra, todo en una transacción.
-- Club activo: completa, sin límite. Con cuenta y sin Club: 3 completas por mes calendario (hora de CDMX).
create or replace function public.club_exportar(p_user uuid, p_herramienta text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.suscripciones%rowtype;
  inicio timestamptz := date_trunc('month', now() at time zone 'America/Mexico_City') at time zone 'America/Mexico_City';
  usadas int;
  limite int := 3;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select * into s from public.suscripciones where user_id = p_user;
  if found and s.estado = 'authorized' and (s.proximo_cobro is null or s.proximo_cobro > now() - interval '3 days') then
    insert into public.exportaciones (user_id, herramienta, completa) values (p_user, p_herramienta, true);
    return jsonb_build_object('completo', true, 'plan', s.plan);
  end if;
  select count(*) into usadas from public.exportaciones where user_id = p_user and completa and creado >= inicio;
  if usadas < limite then
    insert into public.exportaciones (user_id, herramienta, completa) values (p_user, p_herramienta, true);
    return jsonb_build_object('completo', true, 'plan', 'comunidad', 'restantes', limite - usadas - 1);
  end if;
  insert into public.exportaciones (user_id, herramienta, completa) values (p_user, p_herramienta, false);
  return jsonb_build_object('completo', false, 'plan', 'comunidad', 'restantes', 0);
end;
$$;

-- Lugares de Fundador ocupados (los que están activos o a medio pagar).
create or replace function public.club_fundadores()
returns int
language sql
security definer
set search_path = public
as $$ select count(*)::int from public.suscripciones where plan = 'fundador' and estado in ('authorized', 'pending'); $$;

revoke all on function public.club_exportar(uuid, text) from public, anon, authenticated;
revoke all on function public.club_fundadores() from public, anon, authenticated;
grant execute on function public.club_exportar(uuid, text) to service_role;
grant execute on function public.club_fundadores() to service_role;
