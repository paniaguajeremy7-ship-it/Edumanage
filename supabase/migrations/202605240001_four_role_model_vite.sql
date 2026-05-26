insert into roles_permisos (role_id, nombre, descripcion, permisos, activo) values
	('director', 'Director', 'Control administrativo completo', '["*"]'::jsonb, true),
	('encargado', 'Encargado / Padre', 'Inscripciones, documentos, pagos y portal familiar', '["view_enrollments","manage_enrollments","view_student_info","view_own_payments","pay_online","download_receipts","upload_documents"]'::jsonb, true),
	('estudiante', 'Estudiante', 'Portal estudiantil de solo lectura', '["view_own_grades","view_own_attendance","download_transcript","view_own_payments"]'::jsonb, true),
	('profesor', 'Profesor', 'Calificaciones y asistencia de sus secciones', '["view_students","enter_grades","enter_attendance","view_own_grades"]'::jsonb, true)
on conflict (role_id) do update set
	nombre = excluded.nombre,
	descripcion = excluded.descripcion,
	permisos = excluded.permisos,
	activo = true;

insert into usuario_roles (usuario_id, role_id, organizacion_id, sucursal_id, vigente)
select distinct
	usuario_id,
	case
		when role_id = 'admin' then 'director'
		when role_id in ('padres', 'padre', 'staff', 'coordinador', 'contable') then 'encargado'
		else role_id
	end as role_id,
	organizacion_id,
	sucursal_id,
	true
from usuario_roles
where role_id in ('admin', 'director', 'padres', 'padre', 'staff', 'coordinador', 'contable', 'estudiante', 'profesor')
on conflict (usuario_id, role_id, sucursal_id) do update set vigente = true;

update profiles
set role_id = case
	when role_id = 'admin' then 'director'
	when role_id in ('padres', 'padre', 'staff', 'coordinador', 'contable') then 'encargado'
	else role_id
end
where role_id in ('admin', 'padres', 'padre', 'staff', 'coordinador', 'contable');

update roles_permisos
set activo = false
where role_id in ('admin', 'padres', 'padre', 'staff', 'coordinador', 'contable');

create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
	select case coalesce((select role_id from profiles where id = auth.uid()), 'anon')
		when 'admin' then 'director'
		when 'padres' then 'encargado'
		when 'padre' then 'encargado'
		when 'staff' then 'encargado'
		when 'coordinador' then 'encargado'
		when 'contable' then 'encargado'
		else coalesce((select role_id from profiles where id = auth.uid()), 'anon')
	end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select public.current_role() = 'director';
$$;

create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select public.current_role() = 'director';
$$;

create table if not exists teacher_sections (
	id uuid primary key default gen_random_uuid(),
	profesor_id uuid not null references profiles(id) on delete cascade,
	seccion_id uuid not null references secciones(id) on delete cascade,
	organizacion_id uuid references organizaciones(id) on delete cascade,
	sucursal_id uuid references sucursales(id) on delete cascade,
	created_at timestamptz not null default now(),
	unique (profesor_id, seccion_id)
);

alter table teacher_sections enable row level security;

drop trigger if exists teacher_sections_apply_tenant on teacher_sections;
create trigger teacher_sections_apply_tenant
	before insert on teacher_sections
	for each row execute function public.apply_profile_tenant();

create or replace function public.professor_can_access_student(student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select exists (
		select 1
		from teacher_sections ts
		join inscripciones i on i.seccion_id = ts.seccion_id
		where ts.profesor_id = auth.uid()
			and i.estudiante_id = student_id
			and public.same_tenant(i.organizacion_id, i.sucursal_id)
	);
$$;

drop policy if exists "teacher_sections_select" on teacher_sections;
create policy "teacher_sections_select" on teacher_sections for select to authenticated
	using (public.is_admin() or profesor_id = auth.uid());

drop policy if exists "teacher_sections_director_write" on teacher_sections;
create policy "teacher_sections_director_write" on teacher_sections for all to authenticated
	using (public.is_admin())
	with check (public.is_admin());

drop policy if exists "estudiantes_profesor_select" on estudiantes;
create policy "estudiantes_profesor_select" on estudiantes for select to authenticated
	using (public.current_role() = 'profesor' and public.professor_can_access_student(id));

drop policy if exists "calificaciones_select" on calificaciones;
create policy "calificaciones_select" on calificaciones for select to authenticated
	using (
		(public.is_admin() and public.same_tenant(organizacion_id, sucursal_id))
		or public.user_can_view_student(estudiante_id)
		or (public.current_role() = 'profesor' and public.professor_can_access_student(estudiante_id))
	);

drop policy if exists "calificaciones_insert_staff" on calificaciones;
create policy "calificaciones_insert_staff" on calificaciones for insert to authenticated
	with check (
		(public.is_admin() and public.same_tenant(organizacion_id, sucursal_id))
		or (public.current_role() = 'profesor' and public.professor_can_access_student(estudiante_id))
	);

drop policy if exists "calificaciones_update_staff" on calificaciones;
create policy "calificaciones_update_staff" on calificaciones for update to authenticated
	using (
		(public.is_admin() and public.same_tenant(organizacion_id, sucursal_id))
		or (public.current_role() = 'profesor' and public.professor_can_access_student(estudiante_id))
	)
	with check (
		(public.is_admin() and public.same_tenant(organizacion_id, sucursal_id))
		or (public.current_role() = 'profesor' and public.professor_can_access_student(estudiante_id))
	);

drop policy if exists "calificaciones_delete_admin" on calificaciones;
create policy "calificaciones_delete_admin" on calificaciones for delete to authenticated
	using (public.is_admin());

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
	role_from_meta text;
begin
	role_from_meta := coalesce(new.raw_user_meta_data ->> 'role', 'encargado');
	if role_from_meta in ('padres', 'padre', 'staff', 'coordinador', 'contable') then
		role_from_meta := 'encargado';
	end if;
	if role_from_meta not in ('encargado', 'estudiante') then
		role_from_meta := 'encargado';
	end if;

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

drop policy if exists "profiles_self_insert" on profiles;
create policy "profiles_self_insert"
	on profiles for insert
	to authenticated
	with check ((id = auth.uid() and role_id in ('encargado', 'estudiante')) or public.is_admin());

drop policy if exists "email_logs_admin_staff_select" on notificacion_logs;
create policy "email_logs_admin_staff_select"
	on notificacion_logs for select
	to authenticated
	using (public.current_role() in ('director', 'encargado'));

update roles_permisos
set permisos = '["view_students","enter_grades","enter_attendance","view_own_grades"]'::jsonb
where role_id = 'profesor';
