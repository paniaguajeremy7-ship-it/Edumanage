create table if not exists notificaciones (
	id uuid primary key default gen_random_uuid(),
	usuario_id uuid references auth.users(id) on delete cascade,
	titulo text not null,
	mensaje text not null,
	tipo text not null default 'GENERAL',
	leida boolean not null default false,
	accion_url text,
	fecha_creacion timestamptz not null default now(),
	fecha_lectura timestamptz
);

create index if not exists idx_notificaciones_usuario on notificaciones(usuario_id);
create index if not exists idx_notificaciones_leida on notificaciones(leida);
create index if not exists idx_notificaciones_fecha on notificaciones(fecha_creacion);

alter table notificaciones enable row level security;

drop policy if exists "notificaciones_self_select" on notificaciones;
create policy "notificaciones_self_select"
	on notificaciones for select
	to authenticated
	using (usuario_id = auth.uid() or public.is_admin());

drop policy if exists "notificaciones_self_update" on notificaciones;
create policy "notificaciones_self_update"
	on notificaciones for update
	to authenticated
	using (usuario_id = auth.uid() or public.is_admin())
	with check (usuario_id = auth.uid() or public.is_admin());

drop policy if exists "notificaciones_insert_authenticated" on notificaciones;
create policy "notificaciones_insert_authenticated"
	on notificaciones for insert
	to authenticated
	with check (usuario_id = auth.uid() or public.is_admin());

create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select public.current_role() in ('admin', 'director', 'staff', 'coordinador', 'profesor', 'contable');
$$;

create or replace function public.same_tenant(row_organizacion_id uuid, row_sucursal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select public.is_admin()
		or row_organizacion_id = (select organizacion_id from profiles where id = auth.uid())
		or row_sucursal_id = (select sucursal_id from profiles where id = auth.uid());
$$;

create or replace function public.valid_public_tenant(row_organizacion_id uuid, row_sucursal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select exists (
		select 1
		from sucursales s
		where s.id = row_sucursal_id
			and s.organizacion_id = row_organizacion_id
			and s.estado = 'activa'
	);
$$;

create or replace function public.parent_owns_parent(parent_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select exists (
		select 1 from padres p
		where p.id = parent_id and p.auth_user_id = auth.uid()
	);
$$;

create or replace function public.parent_owns_student(student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select exists (
		select 1
		from estudiantes e
		join padres p on p.id = e.padre_id
		where e.id = student_id and p.auth_user_id = auth.uid()
	);
$$;

create or replace function public.parent_owns_enrollment(enrollment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select exists (
		select 1
		from inscripciones i
		where i.id = enrollment_id and public.parent_owns_student(i.estudiante_id)
	);
$$;

create or replace function public.enrollment_tenant_is_valid(student_id uuid, section_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select exists (
		select 1
		from estudiantes e
		join secciones s on s.id = section_id
		where e.id = student_id
			and e.organizacion_id = s.organizacion_id
			and e.sucursal_id = s.sucursal_id
			and s.estado = 'activo'
	);
$$;

do $$
declare
	t text;
begin
	foreach t in array array['grados','secciones','becas','planes_pago','periodos']
	loop
		execute format('drop policy if exists "%s_tenant_select" on %I', t, t);
		execute format('create policy "%s_tenant_select" on %I for select to authenticated using (public.same_tenant(organizacion_id, sucursal_id))', t, t);
		execute format('drop policy if exists "%s_public_select" on %I', t, t);
		execute format('create policy "%s_public_select" on %I for select to anon, authenticated using (estado = ''activo'')', t, t);
		execute format('drop policy if exists "%s_tenant_insert" on %I', t, t);
		execute format('create policy "%s_tenant_insert" on %I for insert to authenticated with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))', t, t);
		execute format('drop policy if exists "%s_tenant_update" on %I', t, t);
		execute format('create policy "%s_tenant_update" on %I for update to authenticated using (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id)) with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))', t, t);
	end loop;
end $$;

drop policy if exists "centros_tenant_select" on centros;
create policy "centros_tenant_select" on centros for select to authenticated
	using (public.same_tenant(organizacion_id, sucursal_id));
drop policy if exists "centros_tenant_insert" on centros;
create policy "centros_tenant_insert" on centros for insert to authenticated
	with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id));
drop policy if exists "centros_tenant_update" on centros;
create policy "centros_tenant_update" on centros for update to authenticated
	using (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))
	with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id));

drop policy if exists "sucursales_public_validate" on sucursales;
create policy "sucursales_public_validate"
	on sucursales for select
	to anon, authenticated
	using (estado = 'activa');

drop policy if exists "padres_tenant_select" on padres;
create policy "padres_tenant_select" on padres for select to authenticated
	using (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id) or auth_user_id = auth.uid());
drop policy if exists "padres_tenant_insert" on padres;
create policy "padres_tenant_insert" on padres for insert to authenticated
	with check (
		(public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))
		or (public.valid_public_tenant(organizacion_id, sucursal_id) and (auth_user_id is null or auth_user_id = auth.uid()))
	);
drop policy if exists "padres_public_insert" on padres;
create policy "padres_public_insert" on padres for insert to anon
	with check (public.valid_public_tenant(organizacion_id, sucursal_id));
drop policy if exists "padres_tenant_update" on padres;
create policy "padres_tenant_update" on padres for update to authenticated
	using (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id) or auth_user_id = auth.uid())
	with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id) or auth_user_id = auth.uid());

drop policy if exists "estudiantes_tenant_select" on estudiantes;
create policy "estudiantes_tenant_select" on estudiantes for select to authenticated
	using ((public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id)) or public.parent_owns_student(id));
drop policy if exists "estudiantes_tenant_insert" on estudiantes;
create policy "estudiantes_tenant_insert" on estudiantes for insert to authenticated
	with check (
		(public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))
		or public.valid_public_tenant(organizacion_id, sucursal_id)
	);
drop policy if exists "estudiantes_public_insert" on estudiantes;
create policy "estudiantes_public_insert" on estudiantes for insert to anon
	with check (public.valid_public_tenant(organizacion_id, sucursal_id));
drop policy if exists "estudiantes_tenant_update" on estudiantes;
create policy "estudiantes_tenant_update" on estudiantes for update to authenticated
	using (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))
	with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id));

drop policy if exists "inscripciones_tenant_select" on inscripciones;
create policy "inscripciones_tenant_select" on inscripciones for select to authenticated
	using ((public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id)) or public.parent_owns_enrollment(id));
drop policy if exists "inscripciones_tenant_insert" on inscripciones;
create policy "inscripciones_tenant_insert" on inscripciones for insert to authenticated
	with check (
		(public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))
		or (public.valid_public_tenant(organizacion_id, sucursal_id) and public.enrollment_tenant_is_valid(estudiante_id, seccion_id))
	);
drop policy if exists "inscripciones_public_insert" on inscripciones;
create policy "inscripciones_public_insert" on inscripciones for insert to anon
	with check (public.valid_public_tenant(organizacion_id, sucursal_id) and public.enrollment_tenant_is_valid(estudiante_id, seccion_id));
drop policy if exists "inscripciones_tenant_update" on inscripciones;
create policy "inscripciones_tenant_update" on inscripciones for update to authenticated
	using (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))
	with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id));

drop policy if exists "transacciones_tenant_select" on transacciones;
create policy "transacciones_tenant_select" on transacciones for select to authenticated
	using ((public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id)) or public.parent_owns_student(estudiante_id));
drop policy if exists "transacciones_tenant_insert" on transacciones;
create policy "transacciones_tenant_insert" on transacciones for insert to authenticated
	with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id));
drop policy if exists "transacciones_tenant_update" on transacciones;
create policy "transacciones_tenant_update" on transacciones for update to authenticated
	using (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))
	with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id));

drop policy if exists "documentos_inscripcion_select" on documentos_inscripcion;
create policy "documentos_inscripcion_select" on documentos_inscripcion for select to authenticated
	using (public.is_staff_or_admin() or public.parent_owns_enrollment(inscripcion_id));
drop policy if exists "documentos_inscripcion_insert" on documentos_inscripcion;
create policy "documentos_inscripcion_insert" on documentos_inscripcion for insert to authenticated
	with check (
		public.is_staff_or_admin()
		or public.parent_owns_enrollment(inscripcion_id)
		or exists (select 1 from inscripciones i where i.id = inscripcion_id)
	);
drop policy if exists "documentos_inscripcion_public_insert" on documentos_inscripcion;
create policy "documentos_inscripcion_public_insert" on documentos_inscripcion for insert to anon
	with check (exists (select 1 from inscripciones i where i.id = inscripcion_id));

drop policy if exists "documentos_inscripcion_anon_upload" on storage.objects;
create policy "documentos_inscripcion_anon_upload"
	on storage.objects for insert
	to anon
	with check (bucket_id = 'documentos-inscripcion');

do $$
begin
	alter publication supabase_realtime add table notificaciones;
exception when duplicate_object then null;
end $$;
