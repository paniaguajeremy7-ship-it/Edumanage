create table if not exists tenant_invitations (
	id uuid primary key default gen_random_uuid(),
	email text not null,
	nombre text,
	role_id text not null references roles_permisos(role_id),
	organizacion_id uuid not null references organizaciones(id) on delete cascade,
	sucursal_id uuid references sucursales(id) on delete set null,
	estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'cancelada')),
	invitado_por uuid references auth.users(id) on delete set null,
	auth_user_id uuid references auth.users(id) on delete set null,
	fecha_creacion timestamptz not null default now(),
	fecha_aceptacion timestamptz
);

create index if not exists idx_tenant_invitations_org on tenant_invitations(organizacion_id);
create index if not exists idx_tenant_invitations_email on tenant_invitations(email);

create table if not exists auditoria_logs (
	id uuid primary key default gen_random_uuid(),
	usuario_id uuid references auth.users(id) on delete set null,
	organizacion_id uuid references organizaciones(id) on delete set null,
	sucursal_id uuid references sucursales(id) on delete set null,
	accion text not null,
	entidad text not null,
	entidad_id text,
	detalle jsonb not null default '{}'::jsonb,
	fecha_creacion timestamptz not null default now()
);

create index if not exists idx_auditoria_logs_org on auditoria_logs(organizacion_id);
create index if not exists idx_auditoria_logs_usuario on auditoria_logs(usuario_id);

alter table tenant_invitations enable row level security;
alter table auditoria_logs enable row level security;

drop policy if exists "organizaciones_admin_write" on organizaciones;
create policy "organizaciones_admin_write"
	on organizaciones for all
	to authenticated
	using (public.is_admin())
	with check (public.is_admin());

drop policy if exists "tenant_invitations_admin_select" on tenant_invitations;
create policy "tenant_invitations_admin_select"
	on tenant_invitations for select
	to authenticated
	using (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id));

drop policy if exists "tenant_invitations_admin_write" on tenant_invitations;
create policy "tenant_invitations_admin_write"
	on tenant_invitations for all
	to authenticated
	using (public.is_admin() and public.same_tenant(organizacion_id, sucursal_id))
	with check (public.is_admin() and public.same_tenant(organizacion_id, sucursal_id));

drop policy if exists "auditoria_logs_admin_select" on auditoria_logs;
create policy "auditoria_logs_admin_select"
	on auditoria_logs for select
	to authenticated
	using (public.is_admin() and public.same_tenant(organizacion_id, sucursal_id));

drop policy if exists "auditoria_logs_admin_insert" on auditoria_logs;
create policy "auditoria_logs_admin_insert"
	on auditoria_logs for insert
	to authenticated
	with check (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id));

drop policy if exists "profiles_admin_read_tenant" on profiles;
create policy "profiles_admin_read_tenant"
	on profiles for select
	to authenticated
	using (
		id = auth.uid()
		or public.is_admin()
		or (public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id))
	);

drop policy if exists "profiles_admin_update_tenant" on profiles;
create policy "profiles_admin_update_tenant"
	on profiles for update
	to authenticated
	using (public.is_admin() and public.same_tenant(organizacion_id, sucursal_id))
	with check (public.is_admin() and public.same_tenant(organizacion_id, sucursal_id));

update roles_permisos set permisos = '["*"]'::jsonb where role_id = 'admin';
update roles_permisos set permisos = '["view_reports","export_reports","manage_staff","manage_tenant","manage_academics","approve_scholarships","close_period"]'::jsonb where role_id = 'director';
update roles_permisos set permisos = '["view_enrollments","manage_enrollments","manage_academics","view_students","view_payments"]'::jsonb where role_id = 'coordinador';
update roles_permisos set permisos = '["view_students","view_enrollments","enter_grades","enter_attendance","view_own_grades"]'::jsonb where role_id = 'profesor';
update roles_permisos set permisos = '["view_financial_reports","export_accounting","reconcile_payments","view_transaction_history","manage_payments"]'::jsonb where role_id = 'contable';
update roles_permisos set permisos = '["view_enrollments","manage_enrollments","view_reports","view_payments"]'::jsonb where role_id = 'staff';
update roles_permisos set permisos = '["view_student_info","view_own_payments","pay_online","download_receipts"]'::jsonb where role_id = 'padres';
update roles_permisos set permisos = '["view_own_grades","view_own_attendance","download_transcript"]'::jsonb where role_id = 'estudiante';

do $$
begin
	alter publication supabase_realtime add table tenant_invitations;
exception when duplicate_object then null;
end $$;

do $$
begin
	alter publication supabase_realtime add table auditoria_logs;
exception when duplicate_object then null;
end $$;
