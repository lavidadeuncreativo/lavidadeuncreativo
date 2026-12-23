-- Club de lavidadeuncreativo: cuentas (Supabase Auth), Club mensual (Mercado Pago, suscripción),
-- licencias de por vida por tandas (Mercado Pago, pago único) y conteo de descargas completas.
-- Solo el servidor (llave de servicio, desde las funciones de Vercel) escribe en estas tablas.
-- Cada persona puede leer únicamente sus propias filas.

-- Personas con cuenta (gratis). Sirve para saber su correo en los avisos de pago y copiarlas a Notion.
create table if not exists public.miembros (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  creado timestamptz not null default now()
);

-- Club mensual ($99 MXN). Una fila por persona.
create table if not exists public.suscripciones (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'club' check (plan = 'club'),
  estado text not null default 'pending' check (estado in ('pending', 'authorized', 'paused', 'cancelled')),
  mp_preapproval_id text unique,
  proximo_cobro timestamptz,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- Tandas de licencias de por vida. Para abrir otra tanda o cambiar un precio se edita esta tabla.
create table if not exists public.tandas (
  tanda int primary key,
  precio numeric(10, 2) not null check (precio > 0),
  cupo int not null check (cupo > 0)
);
insert into public.tandas (tanda, precio, cupo) values (1, 500, 20), (2, 790, 20), (3, 990, 20)
on conflict (tanda) do nothing;

-- Licencias de por vida. Una reserva dura 30 minutos mientras la persona paga.
create table if not exists public.licencias (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tanda int not null references public.tandas(tanda),
  precio numeric(10, 2) not null,
  estado text not null default 'pending' check (estado in ('pending', 'approved', 'rejected', 'expired', 'refunded')),
  mp_preference_id text unique,
  mp_payment_id text unique,
  expira timestamptz not null default now() + interval '30 minutes',
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create unique index if not exists licencias_una_por_persona on public.licencias (user_id) where estado = 'approved';
create index if not exists licencias_tanda on public.licencias (tanda, estado);
create index if not exists licencias_user on public.licencias (user_id);

create table if not exists public.exportaciones (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  herramienta text not null check (herramienta in ('sintetiko', 'codedaw')),
  completa boolean not null,
  creado timestamptz not null default now()
);
create index if not exists exportaciones_user_mes on public.exportaciones (user_id, creado);

alter table public.miembros enable row level security;
alter table public.suscripciones enable row level security;
alter table public.tandas enable row level security;
alter table public.licencias enable row level security;
alter table public.exportaciones enable row level security;
drop policy if exists "ver mi cuenta" on public.miembros;
create policy "ver mi cuenta" on public.miembros for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "ver mi suscripcion" on public.suscripciones;
create policy "ver mi suscripcion" on public.suscripciones for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "ver mis licencias" on public.licencias;
create policy "ver mis licencias" on public.licencias for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "ver mis exportaciones" on public.exportaciones;
create policy "ver mis exportaciones" on public.exportaciones for select to authenticated using (user_id = (select auth.uid()));

-- Qué tiene la persona: 'vida', 'club' o 'gratis'. El Club cancelado sigue activo hasta el final del periodo pagado.
create or replace function public.club_plan(p_user uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when exists (select 1 from public.licencias where user_id = p_user and estado = 'approved') then 'vida'
    when exists (select 1 from public.suscripciones where user_id = p_user and (
      (estado = 'authorized' and (proximo_cobro is null or proximo_cobro > now() - interval '3 days'))
      or (estado = 'cancelled' and proximo_cobro > now()))) then 'club'
    else 'gratis'
  end;
$$;

-- Decide si una descarga sale completa y la registra, todo en una transacción.
-- Club o de por vida: completa, sin límite. Cuenta gratis: 3 completas por mes calendario (hora de CDMX).
create or replace function public.club_exportar(p_user uuid, p_herramienta text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  plan text;
  inicio timestamptz := date_trunc('month', now() at time zone 'America/Mexico_City') at time zone 'America/Mexico_City';
  usadas int;
  limite int := 3;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  plan := public.club_plan(p_user);
  if plan <> 'gratis' then
    insert into public.exportaciones (user_id, herramienta, completa) values (p_user, p_herramienta, true);
    return jsonb_build_object('completo', true, 'plan', plan);
  end if;
  select count(*) into usadas from public.exportaciones where user_id = p_user and completa and creado >= inicio;
  if usadas < limite then
    insert into public.exportaciones (user_id, herramienta, completa) values (p_user, p_herramienta, true);
    return jsonb_build_object('completo', true, 'plan', 'gratis', 'restantes', limite - usadas - 1);
  end if;
  insert into public.exportaciones (user_id, herramienta, completa) values (p_user, p_herramienta, false);
  return jsonb_build_object('completo', false, 'plan', 'gratis', 'restantes', 0);
end;
$$;

-- Descargas completas que le quedan este mes a una cuenta gratis.
create or replace function public.club_restantes(p_user uuid)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select greatest(0, 3 - count(*)::int) from public.exportaciones
  where user_id = p_user and completa
    and creado >= date_trunc('month', now() at time zone 'America/Mexico_City') at time zone 'America/Mexico_City';
$$;

-- La tanda que está a la venta: la primera con lugares libres (vendidas + reservas vigentes < cupo).
-- Regresa null cuando ya no queda ninguna.
create or replace function public.club_tanda_actual()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('tanda', t.tanda, 'precio', t.precio, 'cupo', t.cupo, 'quedan', t.cupo - o.ocupadas)
  from public.tandas t
  cross join lateral (
    select count(*)::int as ocupadas from public.licencias l
    where l.tanda = t.tanda and (l.estado = 'approved' or (l.estado = 'pending' and l.expira > now()))
  ) o
  where o.ocupadas < t.cupo
  order by t.tanda
  limit 1;
$$;

-- Aparta una licencia de la tanda actual por 30 minutos mientras la persona paga.
create or replace function public.club_reservar_licencia(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t jsonb;
  nueva public.licencias%rowtype;
begin
  perform pg_advisory_xact_lock(hashtext('club-licencias'));
  if exists (select 1 from public.licencias where user_id = p_user and estado = 'approved') then
    return jsonb_build_object('error', 'ya-tiene');
  end if;
  update public.licencias set estado = 'expired', actualizado = now() where user_id = p_user and estado = 'pending';
  t := public.club_tanda_actual();
  if t is null then return jsonb_build_object('error', 'agotado'); end if;
  insert into public.licencias (user_id, tanda, precio) values (p_user, (t->>'tanda')::int, (t->>'precio')::numeric) returning * into nueva;
  return jsonb_build_object('id', nueva.id, 'tanda', nueva.tanda, 'precio', nueva.precio);
end;
$$;

-- Registra lo que dijo Mercado Pago de un pago de licencia. Solo se aprueba si el monto es el de la reserva.
-- Un pago aprobado se respeta aunque la reserva ya hubiera vencido: la persona pagó.
create or replace function public.club_licencia_pago(p_id bigint, p_payment text, p_status text, p_monto numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  l public.licencias%rowtype;
  nuevo text;
begin
  select * into l from public.licencias where id = p_id for update;
  if not found then return jsonb_build_object('error', 'no-existe'); end if;
  nuevo := case
    when p_status = 'approved' and p_monto = l.precio then 'approved'
    when p_status in ('refunded', 'charged_back') then 'refunded'
    when p_status in ('rejected', 'cancelled') and l.estado <> 'approved' then 'rejected'
    else l.estado
  end;
  if nuevo = 'approved' and l.estado <> 'approved' and exists (select 1 from public.licencias where user_id = l.user_id and estado = 'approved' and id <> l.id) then
    nuevo := l.estado; -- ya tenía una: el pago se revisa a mano y se devuelve
  end if;
  update public.licencias set estado = nuevo, mp_payment_id = coalesce(p_payment, mp_payment_id), actualizado = now() where id = p_id;
  return jsonb_build_object('user_id', l.user_id, 'estado', nuevo, 'antes', l.estado, 'tanda', l.tanda);
end;
$$;

revoke all on function public.club_plan(uuid) from public, anon, authenticated;
revoke all on function public.club_exportar(uuid, text) from public, anon, authenticated;
revoke all on function public.club_restantes(uuid) from public, anon, authenticated;
revoke all on function public.club_tanda_actual() from public, anon, authenticated;
revoke all on function public.club_reservar_licencia(uuid) from public, anon, authenticated;
revoke all on function public.club_licencia_pago(bigint, text, text, numeric) from public, anon, authenticated;
grant execute on function public.club_plan(uuid) to service_role;
grant execute on function public.club_exportar(uuid, text) to service_role;
grant execute on function public.club_restantes(uuid) to service_role;
grant execute on function public.club_tanda_actual() to service_role;
grant execute on function public.club_reservar_licencia(uuid) to service_role;
grant execute on function public.club_licencia_pago(bigint, text, text, numeric) to service_role;
