-- Ejecuta este archivo en Supabase SQL Editor si ves 401 al cargar:
-- grados, secciones, planes_pago, becas o sucursales desde /enrollment.
-- Este fix es idempotente y solo abre lecturas publicas necesarias para el formulario.

drop policy if exists "grados_public_select" on grados;
create policy "grados_public_select"
	on grados for select
	to anon, authenticated
	using (estado = 'activo');

drop policy if exists "secciones_public_select" on secciones;
create policy "secciones_public_select"
	on secciones for select
	to anon, authenticated
	using (estado = 'activo');

drop policy if exists "planes_pago_public_select" on planes_pago;
create policy "planes_pago_public_select"
	on planes_pago for select
	to anon, authenticated
	using (estado = 'activo');

drop policy if exists "becas_public_select" on becas;
create policy "becas_public_select"
	on becas for select
	to anon, authenticated
	using (estado = 'activo');

drop policy if exists "sucursales_public_validate" on sucursales;
create policy "sucursales_public_validate"
	on sucursales for select
	to anon, authenticated
	using (estado = 'activa');

drop policy if exists "padres_public_insert" on padres;
create policy "padres_public_insert"
	on padres for insert
	to anon
	with check (
		exists (
			select 1
			from sucursales s
			where s.id = sucursal_id
				and s.organizacion_id = organizacion_id
				and s.estado = 'activa'
		)
	);

drop policy if exists "estudiantes_public_insert" on estudiantes;
create policy "estudiantes_public_insert"
	on estudiantes for insert
	to anon
	with check (
		exists (
			select 1
			from sucursales s
			where s.id = sucursal_id
				and s.organizacion_id = organizacion_id
				and s.estado = 'activa'
		)
	);

drop policy if exists "inscripciones_public_insert" on inscripciones;
create policy "inscripciones_public_insert"
	on inscripciones for insert
	to anon
	with check (
		exists (
			select 1
			from estudiantes e
			join secciones s on s.id = seccion_id
			where e.id = estudiante_id
				and e.organizacion_id = organizacion_id
				and e.sucursal_id = sucursal_id
				and s.organizacion_id = organizacion_id
				and s.sucursal_id = sucursal_id
				and s.estado = 'activo'
		)
	);
