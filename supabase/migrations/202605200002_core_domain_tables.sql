create table if not exists centros (
	id uuid primary key default gen_random_uuid(),
	nombre text not null,
	direccion text,
	telefono text,
	email text,
	ciudad text,
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists grados (
	id uuid primary key default gen_random_uuid(),
	nombre text not null,
	nivel text,
	descripcion text,
	estado text not null default 'activo',
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists secciones (
	id uuid primary key default gen_random_uuid(),
	nombre text not null,
	grado_id uuid references grados(id) on delete set null,
	aula text,
	cupo_maximo integer not null default 0,
	cupo_actual integer not null default 0,
	estado text not null default 'activo',
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists padres (
	id uuid primary key default gen_random_uuid(),
	auth_user_id uuid references auth.users(id) on delete set null,
	nombre text not null,
	apellido text,
	email text,
	telefono text,
	cedula text,
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists estudiantes (
	id uuid primary key default gen_random_uuid(),
	nombre text not null,
	apellido text not null,
	fecha_nacimiento date,
	genero text,
	padre_id uuid references padres(id) on delete set null,
	email_padre text,
	telefono_padre text,
	estado text not null default 'activo',
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists becas (
	id uuid primary key default gen_random_uuid(),
	nombre text not null,
	porcentaje_descuento numeric(5,2) not null default 0,
	descripcion text,
	estado text not null default 'activo',
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists planes_pago (
	id uuid primary key default gen_random_uuid(),
	nombre text not null,
	monto_cuota numeric(12,2) not null default 0,
	cuotas integer not null default 1,
	descripcion text,
	estado text not null default 'activo',
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists periodos (
	id uuid primary key default gen_random_uuid(),
	nombre text not null,
	fecha_inicio date not null,
	fecha_fin date not null,
	estado text not null default 'activo',
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists inscripciones (
	id uuid primary key default gen_random_uuid(),
	estudiante_id uuid references estudiantes(id) on delete cascade,
	seccion_id uuid references secciones(id) on delete set null,
	plan_pago_id uuid references planes_pago(id) on delete set null,
	beca_id uuid references becas(id) on delete set null,
	estado text not null default 'pendiente',
	fecha_inscripcion timestamptz not null default now(),
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create table if not exists documentos_inscripcion (
	id uuid primary key default gen_random_uuid(),
	inscripcion_id uuid references inscripciones(id) on delete cascade,
	tipo text not null,
	archivo_url text,
	estado text not null default 'pendiente',
	created_at timestamptz not null default now()
);

create table if not exists transacciones (
	id uuid primary key default gen_random_uuid(),
	estudiante_id uuid references estudiantes(id) on delete set null,
	inscripcion_id uuid references inscripciones(id) on delete set null,
	concepto text not null,
	monto numeric(12,2) not null default 0,
	estado text not null default 'pendiente',
	fecha_pago timestamptz,
	stripe_session_id text,
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

create or replace function public.tenant_visible(row_organizacion_id uuid, row_sucursal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select public.is_admin()
		or row_organizacion_id is null
		or row_organizacion_id = (select organizacion_id from profiles where id = auth.uid())
		or row_sucursal_id = (select sucursal_id from profiles where id = auth.uid());
$$;

create or replace function public.apply_profile_tenant()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
	p profiles;
begin
	select * into p from profiles where id = auth.uid();
	if new.organizacion_id is null then new.organizacion_id := p.organizacion_id; end if;
	if new.sucursal_id is null then new.sucursal_id := p.sucursal_id; end if;
	return new;
end;
$$;

do $$
declare
	t text;
begin
	foreach t in array array['centros','grados','secciones','padres','estudiantes','becas','planes_pago','periodos','inscripciones','transacciones']
	loop
		execute format('alter table %I enable row level security', t);
		execute format('drop policy if exists "%s_tenant_select" on %I', t, t);
		execute format('create policy "%s_tenant_select" on %I for select to authenticated using (public.tenant_visible(organizacion_id, sucursal_id))', t, t);
		execute format('drop policy if exists "%s_tenant_insert" on %I', t, t);
		execute format('create policy "%s_tenant_insert" on %I for insert to authenticated with check (public.tenant_visible(organizacion_id, sucursal_id))', t, t);
		execute format('drop policy if exists "%s_tenant_update" on %I', t, t);
		execute format('create policy "%s_tenant_update" on %I for update to authenticated using (public.tenant_visible(organizacion_id, sucursal_id)) with check (public.tenant_visible(organizacion_id, sucursal_id))', t, t);
		execute format('drop policy if exists "%s_admin_delete" on %I', t, t);
		execute format('create policy "%s_admin_delete" on %I for delete to authenticated using (public.is_admin())', t, t);
		execute format('drop trigger if exists %I on %I', t || '_apply_tenant', t);
		execute format('create trigger %I before insert on %I for each row execute function public.apply_profile_tenant()', t || '_apply_tenant', t);
	end loop;
end $$;

alter table documentos_inscripcion enable row level security;
drop policy if exists "documentos_inscripcion_select" on documentos_inscripcion;
create policy "documentos_inscripcion_select" on documentos_inscripcion for select to authenticated using (true);
drop policy if exists "documentos_inscripcion_insert" on documentos_inscripcion;
create policy "documentos_inscripcion_insert" on documentos_inscripcion for insert to authenticated with check (true);

do $$
declare
	t text;
begin
	foreach t in array array['centros','grados','secciones','padres','estudiantes','becas','planes_pago','periodos','inscripciones','documentos_inscripcion','transacciones']
	loop
		begin
			execute format('alter publication supabase_realtime add table %I', t);
		exception when duplicate_object then null;
		end;
	end loop;
end $$;
