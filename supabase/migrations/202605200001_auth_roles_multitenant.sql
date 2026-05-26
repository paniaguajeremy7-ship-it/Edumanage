create extension if not exists "pgcrypto";

create table if not exists organizaciones (
	id uuid primary key default gen_random_uuid(),
	nombre text not null,
	slug text not null unique,
	estado text not null default 'activa' check (estado in ('activa', 'suspendida')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists sucursales (
	id uuid primary key default gen_random_uuid(),
	organizacion_id uuid not null references organizaciones(id) on delete cascade,
	codigo text not null unique,
	nombre text not null,
	direccion text,
	estado text not null default 'activa' check (estado in ('activa', 'inactiva')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists roles_permisos (
	role_id text primary key,
	nombre text not null,
	descripcion text,
	permisos jsonb not null default '[]'::jsonb,
	activo boolean not null default true,
	created_at timestamptz not null default now()
);

create table if not exists profiles (
	id uuid primary key references auth.users(id) on delete cascade,
	email text not null,
	nombre text,
	role_id text not null default 'padres' references roles_permisos(role_id),
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	estado text not null default 'activo' check (estado in ('activo', 'pendiente', 'suspendido')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists usuario_roles (
	id uuid primary key default gen_random_uuid(),
	usuario_id uuid not null references auth.users(id) on delete cascade,
	role_id text not null references roles_permisos(role_id),
	organizacion_id uuid references organizaciones(id) on delete cascade,
	sucursal_id uuid references sucursales(id) on delete cascade,
	vigente boolean not null default true,
	fecha_asignacion timestamptz not null default now(),
	unique nulls not distinct (usuario_id, role_id, sucursal_id)
);

create table if not exists notificacion_logs (
	id uuid primary key default gen_random_uuid(),
	usuario_id uuid references auth.users(id) on delete set null,
	tipo text not null,
	destinatario text not null,
	concepto text,
	estado text not null check (estado in ('enviado', 'fallido', 'en_espera')),
	provider_message_id text,
	error_mensaje text,
	metadata jsonb not null default '{}'::jsonb,
	fecha_creacion timestamptz not null default now()
);

insert into storage.buckets (id, name, public)
values ('documentos-inscripcion', 'documentos-inscripcion', false)
on conflict (id) do nothing;

insert into roles_permisos (role_id, nombre, descripcion, permisos) values
	('admin', 'Administrador', 'Acceso total', '["*"]'),
	('director', 'Director', 'Gestion ejecutiva y reportes', '["view_reports","export_reports","manage_staff","close_period","approve_scholarships"]'),
	('coordinador', 'Coordinador Academico', 'Operacion academica', '["view_enrollments","view_grades","modify_attendance","view_payments"]'),
	('profesor', 'Profesor', 'Docencia y seguimiento', '["view_students","enter_grades","enter_attendance","view_own_grades"]'),
	('contable', 'Contable', 'Finanzas y conciliacion', '["view_financial_reports","export_accounting","reconcile_payments","view_transaction_history"]'),
	('staff', 'Personal Escolar', 'Operaciones generales', '["view_enrollments","manage_enrollments","view_reports","view_payments"]'),
	('padres', 'Padre o Tutor', 'Portal familiar', '["view_student_info","view_own_payments","pay_online","download_receipts"]'),
	('estudiante', 'Estudiante', 'Portal estudiantil', '["view_own_grades","view_own_attendance","download_transcript"]')
on conflict (role_id) do update set
	nombre = excluded.nombre,
	descripcion = excluded.descripcion,
	permisos = excluded.permisos,
	activo = true;

create or replace function public.current_profile()
returns profiles
language sql
stable
security definer
set search_path = public
as $$
	select * from profiles where id = auth.uid();
$$;

create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
	select coalesce((select role_id from profiles where id = auth.uid()), 'anon');
$$;

create or replace function public.current_sucursal_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
	select sucursal_id from profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select public.current_role() in ('admin', 'director');
$$;

create or replace function public.validate_user_branch()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
	branch_org uuid;
begin
	if new.sucursal_id is null then
		return new;
	end if;

	select organizacion_id into branch_org
	from sucursales
	where id = new.sucursal_id and estado = 'activa';

	if branch_org is null then
		raise exception 'Sucursal invalida o inactiva';
	end if;

	if new.organizacion_id is not null and new.organizacion_id <> branch_org then
		raise exception 'La sucursal no pertenece a la organizacion indicada';
	end if;

	new.organizacion_id := branch_org;
	return new;
end;
$$;

drop trigger if exists profiles_validate_branch on profiles;
create trigger profiles_validate_branch
	before insert or update of organizacion_id, sucursal_id on profiles
	for each row execute function validate_user_branch();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
	if auth.uid() = new.id and old.role_id is distinct from new.role_id and not public.is_admin() then
		raise exception 'No puedes cambiar tu propio rol desde el cliente';
	end if;

	return new;
end;
$$;

drop trigger if exists profiles_protect_role on profiles;
create trigger profiles_protect_role
	before update of role_id on profiles
	for each row execute function protect_profile_role();

alter table organizaciones enable row level security;
alter table sucursales enable row level security;
alter table roles_permisos enable row level security;
alter table profiles enable row level security;
alter table usuario_roles enable row level security;
alter table notificacion_logs enable row level security;

drop policy if exists "roles_visibles_para_autenticados" on roles_permisos;
create policy "roles_visibles_para_autenticados"
	on roles_permisos for select
	to authenticated
	using (activo = true);

drop policy if exists "profiles_self_select" on profiles;
create policy "profiles_self_select"
	on profiles for select
	to authenticated
	using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_self_insert" on profiles;
create policy "profiles_self_insert"
	on profiles for insert
	to authenticated
	with check ((id = auth.uid() and role_id = 'padres') or public.is_admin());

drop policy if exists "profiles_self_update" on profiles;
create policy "profiles_self_update"
	on profiles for update
	to authenticated
	using (id = auth.uid() or public.is_admin())
	with check (id = auth.uid() or public.is_admin());

drop policy if exists "tenant_org_select" on organizaciones;
create policy "tenant_org_select"
	on organizaciones for select
	to authenticated
	using (public.is_admin() or id = (select organizacion_id from profiles where profiles.id = auth.uid()));

drop policy if exists "tenant_branch_select" on sucursales;
create policy "tenant_branch_select"
	on sucursales for select
	to authenticated
	using (
		public.is_admin()
		or organizacion_id = (select organizacion_id from profiles where profiles.id = auth.uid())
	);

drop policy if exists "tenant_branch_admin_write" on sucursales;
create policy "tenant_branch_admin_write"
	on sucursales for all
	to authenticated
	using (public.is_admin())
	with check (public.is_admin());

drop policy if exists "usuario_roles_self_or_admin" on usuario_roles;
create policy "usuario_roles_self_or_admin"
	on usuario_roles for select
	to authenticated
	using (usuario_id = auth.uid() or public.is_admin());

drop policy if exists "usuario_roles_admin_write" on usuario_roles;
create policy "usuario_roles_admin_write"
	on usuario_roles for all
	to authenticated
	using (public.is_admin())
	with check (public.is_admin());

drop policy if exists "email_logs_admin_staff_select" on notificacion_logs;
create policy "email_logs_admin_staff_select"
	on notificacion_logs for select
	to authenticated
	using (public.current_role() in ('admin', 'director', 'staff', 'contable'));

drop policy if exists "email_logs_insert_authenticated" on notificacion_logs;
create policy "email_logs_insert_authenticated"
	on notificacion_logs for insert
	to authenticated
	with check (true);

drop policy if exists "documentos_inscripcion_authenticated_upload" on storage.objects;
create policy "documentos_inscripcion_authenticated_upload"
	on storage.objects for insert
	to authenticated
	with check (bucket_id = 'documentos-inscripcion');

drop policy if exists "documentos_inscripcion_authenticated_read" on storage.objects;
create policy "documentos_inscripcion_authenticated_read"
	on storage.objects for select
	to authenticated
	using (bucket_id = 'documentos-inscripcion');

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
	role_from_meta text;
begin
	role_from_meta := 'padres';

	insert into profiles (id, email, nombre, role_id, organizacion_id, sucursal_id, estado)
	values (
		new.id,
		new.email,
		coalesce(new.raw_user_meta_data ->> 'name', new.email),
		role_from_meta,
		nullif(new.raw_user_meta_data ->> 'organizacion_id', '')::uuid,
		nullif(new.raw_user_meta_data ->> 'sucursal_id', '')::uuid,
		'activo'
	)
	on conflict (id) do update set
		email = excluded.email,
		nombre = excluded.nombre,
		role_id = excluded.role_id,
		organizacion_id = excluded.organizacion_id,
		sucursal_id = excluded.sucursal_id,
		updated_at = now();

	insert into usuario_roles (usuario_id, role_id, organizacion_id, sucursal_id)
	values (
		new.id,
		role_from_meta,
		nullif(new.raw_user_meta_data ->> 'organizacion_id', '')::uuid,
		nullif(new.raw_user_meta_data ->> 'sucursal_id', '')::uuid
	)
	on conflict (usuario_id, role_id, sucursal_id) do update set vigente = true;

	return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
	after insert on auth.users
	for each row execute function public.handle_new_auth_user();

do $$
begin
	alter publication supabase_realtime add table profiles;
exception when duplicate_object then null;
end $$;

do $$
begin
	alter publication supabase_realtime add table sucursales;
exception when duplicate_object then null;
end $$;

do $$
begin
	alter publication supabase_realtime add table usuario_roles;
exception when duplicate_object then null;
end $$;
