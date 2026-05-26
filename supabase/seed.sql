insert into organizaciones (nombre, slug, estado)
values ('EduManage Demo', 'edumanage-demo', 'activa')
on conflict (slug) do update set nombre = excluded.nombre, estado = excluded.estado;

insert into sucursales (organizacion_id, codigo, nombre, direccion, estado)
select id, 'SEDE-001', 'Sede Principal', 'Direccion principal', 'activa'
from organizaciones
where slug = 'edumanage-demo'
on conflict (codigo) do update set
	nombre = excluded.nombre,
	direccion = excluded.direccion,
	estado = excluded.estado;

insert into grados (nombre, nivel, descripcion, estado, organizacion_id, sucursal_id)
select 'Primero', 'Basica', 'Grado inicial de prueba', 'activo', o.id, s.id
from organizaciones o
join sucursales s on s.organizacion_id = o.id
where o.slug = 'edumanage-demo' and s.codigo = 'SEDE-001'
and not exists (select 1 from grados where nombre = 'Primero' and sucursal_id = s.id);

insert into secciones (nombre, grado_id, aula, cupo_maximo, cupo_actual, estado, organizacion_id, sucursal_id)
select 'A', g.id, 'A-101', 30, 0, 'activo', g.organizacion_id, g.sucursal_id
from grados g
where g.nombre = 'Primero'
and not exists (select 1 from secciones where nombre = 'A' and grado_id = g.id);

insert into planes_pago (nombre, monto_cuota, cuotas, descripcion, estado, organizacion_id, sucursal_id)
select 'Mensual Basico', 100.00, 10, 'Plan de prueba mensual', 'activo', o.id, s.id
from organizaciones o
join sucursales s on s.organizacion_id = o.id
where o.slug = 'edumanage-demo' and s.codigo = 'SEDE-001'
and not exists (select 1 from planes_pago where nombre = 'Mensual Basico' and sucursal_id = s.id);

insert into becas (nombre, porcentaje_descuento, descripcion, estado, organizacion_id, sucursal_id)
select 'Excelencia', 25, 'Beca de prueba', 'activo', o.id, s.id
from organizaciones o
join sucursales s on s.organizacion_id = o.id
where o.slug = 'edumanage-demo' and s.codigo = 'SEDE-001'
and not exists (select 1 from becas where nombre = 'Excelencia' and sucursal_id = s.id);
