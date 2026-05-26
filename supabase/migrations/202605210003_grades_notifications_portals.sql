create table if not exists calificaciones (
	id uuid primary key default gen_random_uuid(),
	estudiante_id uuid not null references estudiantes(id) on delete cascade,
	inscripcion_id uuid references inscripciones(id) on delete set null,
	periodo_id uuid references periodos(id) on delete set null,
	materia text not null,
	calificacion numeric(5,2) not null default 0,
	observacion text,
	fecha_registro timestamptz not null default now(),
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	created_at timestamptz not null default now()
);

alter table calificaciones enable row level security;

drop trigger if exists calificaciones_apply_tenant on calificaciones;
create trigger calificaciones_apply_tenant
	before insert on calificaciones
	for each row execute function public.apply_profile_tenant();

drop policy if exists "calificaciones_select" on calificaciones;
create policy "calificaciones_select" on calificaciones for select to authenticated
	using (
		public.is_staff_or_admin()
		and public.same_tenant(organizacion_id, sucursal_id)
		or public.user_can_view_student(estudiante_id)
	);

drop policy if exists "calificaciones_insert_staff" on calificaciones;
create policy "calificaciones_insert_staff" on calificaciones for insert to authenticated
	with check (
		public.current_role() in ('admin', 'director', 'coordinador', 'profesor')
		and public.same_tenant(organizacion_id, sucursal_id)
	);

drop policy if exists "calificaciones_update_staff" on calificaciones;
create policy "calificaciones_update_staff" on calificaciones for update to authenticated
	using (
		public.current_role() in ('admin', 'director', 'coordinador', 'profesor')
		and public.same_tenant(organizacion_id, sucursal_id)
	)
	with check (
		public.current_role() in ('admin', 'director', 'coordinador', 'profesor')
		and public.same_tenant(organizacion_id, sucursal_id)
	);

drop policy if exists "calificaciones_delete_admin" on calificaciones;
create policy "calificaciones_delete_admin" on calificaciones for delete to authenticated
	using (public.current_role() in ('admin', 'director'));

drop policy if exists "notificaciones_self_insert" on notificaciones;
create policy "notificaciones_self_insert"
	on notificaciones for insert
	to authenticated
	with check (usuario_id = auth.uid() or public.is_staff_or_admin());

update roles_permisos
set permisos = '["view_students","enter_grades","enter_attendance","view_own_grades"]'::jsonb
where role_id = 'profesor';

update roles_permisos
set permisos = '["view_enrollments","manage_enrollments","manage_academics","view_grades","modify_attendance","view_payments","enter_grades"]'::jsonb
where role_id = 'coordinador';

do $$
begin
	alter publication supabase_realtime add table calificaciones;
exception when duplicate_object then null;
end $$;
