alter table estudiantes add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
alter table estudiantes add column if not exists email text;

create index if not exists idx_estudiantes_auth_user on estudiantes(auth_user_id);
create unique index if not exists idx_estudiantes_auth_user_unique
	on estudiantes(auth_user_id)
	where auth_user_id is not null;

create or replace function public.user_can_view_student(student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
	select exists (
		select 1
		from estudiantes e
		left join padres p on p.id = e.padre_id
		where e.id = student_id
			and (
				e.auth_user_id = auth.uid()
				or p.auth_user_id = auth.uid()
				or (public.is_staff_or_admin() and public.same_tenant(e.organizacion_id, e.sucursal_id))
			)
	);
$$;

drop policy if exists "profiles_self_insert" on profiles;
create policy "profiles_self_insert"
	on profiles for insert
	to authenticated
	with check ((id = auth.uid() and role_id in ('padres', 'estudiante')) or public.is_admin());

drop policy if exists "estudiantes_tenant_select" on estudiantes;
create policy "estudiantes_tenant_select" on estudiantes for select to authenticated
	using (public.user_can_view_student(id));

drop policy if exists "inscripciones_tenant_select" on inscripciones;
create policy "inscripciones_tenant_select" on inscripciones for select to authenticated
	using ((public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id)) or public.user_can_view_student(estudiante_id));

drop policy if exists "transacciones_tenant_select" on transacciones;
create policy "transacciones_tenant_select" on transacciones for select to authenticated
	using ((public.is_staff_or_admin() and public.same_tenant(organizacion_id, sucursal_id)) or public.user_can_view_student(estudiante_id));

drop policy if exists "documentos_inscripcion_select" on documentos_inscripcion;
create policy "documentos_inscripcion_select" on documentos_inscripcion for select to authenticated
	using (
		public.is_staff_or_admin()
		or exists (
			select 1
			from inscripciones i
			where i.id = inscripcion_id
				and public.user_can_view_student(i.estudiante_id)
		)
	);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
	role_from_meta text;
	student_name text;
	first_name text;
	last_name text;
	org_id uuid;
	branch_id uuid;
begin
	role_from_meta := coalesce(new.raw_user_meta_data ->> 'role', 'padres');
	if role_from_meta not in ('padres', 'estudiante') then
		role_from_meta := 'padres';
	end if;

	begin
		org_id := nullif(new.raw_user_meta_data ->> 'organizacion_id', '')::uuid;
	exception when invalid_text_representation then
		org_id := null;
	end;

	begin
		branch_id := nullif(new.raw_user_meta_data ->> 'sucursal_id', '')::uuid;
	exception when invalid_text_representation then
		branch_id := null;
	end;
	student_name := coalesce(new.raw_user_meta_data ->> 'name', new.email);
	first_name := split_part(student_name, ' ', 1);
	last_name := nullif(trim(substr(student_name, length(first_name) + 1)), '');

	insert into profiles (id, email, nombre, role_id, organizacion_id, sucursal_id, estado)
	values (
		new.id,
		new.email,
		student_name,
		role_from_meta,
		org_id,
		branch_id,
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
	values (new.id, role_from_meta, org_id, branch_id)
	on conflict (usuario_id, role_id, sucursal_id) do update set vigente = true;

	if role_from_meta = 'estudiante' then
		if not exists (select 1 from estudiantes where auth_user_id = new.id) then
			insert into estudiantes (auth_user_id, nombre, apellido, email, estado, organizacion_id, sucursal_id)
			values (
				new.id,
				first_name,
				coalesce(last_name, ''),
				new.email,
				'activo',
				org_id,
				branch_id
			);
		end if;
	end if;

	return new;
end;
$$;
