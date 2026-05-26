export const commonStatusOptions = [
	{ value: 'activo', label: 'Activo' },
	{ value: 'pendiente', label: 'Pendiente' },
	{ value: 'inactivo', label: 'Inactivo' },
];

export const gradeFields = [
	{ name: 'nombre', label: 'Nombre', required: true },
	{ name: 'nivel', label: 'Nivel' },
	{ name: 'descripcion', label: 'Descripcion' },
	{ name: 'estado', label: 'Estado', defaultValue: 'activo', options: commonStatusOptions },
];

export const sectionFields = [
	{ name: 'nombre', label: 'Nombre', required: true },
	{ name: 'grado_id', label: 'ID del grado', required: true },
	{ name: 'aula', label: 'Aula' },
	{ name: 'cupo_maximo', label: 'Cupo maximo', type: 'number', defaultValue: 0 },
	{ name: 'cupo_actual', label: 'Cupo actual', type: 'number', defaultValue: 0 },
	{ name: 'estado', label: 'Estado', defaultValue: 'activo', options: commonStatusOptions },
];

export const studentFields = [
	{ name: 'nombre', label: 'Nombre', required: true },
	{ name: 'apellido', label: 'Apellido', required: true },
	{ name: 'fecha_nacimiento', label: 'Fecha nacimiento', type: 'date' },
	{ name: 'genero', label: 'Genero', options: [
		{ value: 'masculino', label: 'Masculino' },
		{ value: 'femenino', label: 'Femenino' },
		{ value: 'otro', label: 'Otro' },
	], optional: true },
	{ name: 'padre_id', label: 'ID padre/tutor' },
	{ name: 'email_padre', label: 'Email padre' },
	{ name: 'telefono_padre', label: 'Telefono padre' },
	{ name: 'estado', label: 'Estado', defaultValue: 'activo', options: commonStatusOptions },
];

export const enrollmentFields = [
	{ name: 'estudiante_id', label: 'ID estudiante', required: true },
	{ name: 'seccion_id', label: 'ID seccion', required: true },
	{ name: 'plan_pago_id', label: 'ID plan pago' },
	{ name: 'beca_id', label: 'ID beca' },
	{ name: 'estado', label: 'Estado', defaultValue: 'pendiente', options: [
		{ value: 'pendiente', label: 'Pendiente' },
		{ value: 'activo', label: 'Activo' },
		{ value: 'aprobado', label: 'Aprobado' },
		{ value: 'rechazado', label: 'Rechazado' },
	] },
];

export const transactionFields = [
	{ name: 'estudiante_id', label: 'ID estudiante', required: true },
	{ name: 'inscripcion_id', label: 'ID inscripcion' },
	{ name: 'concepto', label: 'Concepto', required: true },
	{ name: 'monto', label: 'Monto', type: 'currency', defaultValue: 0, required: true },
	{ name: 'estado', label: 'Estado', defaultValue: 'pendiente', options: [
		{ value: 'pendiente', label: 'Pendiente' },
		{ value: 'pagado', label: 'Pagado' },
		{ value: 'fallido', label: 'Fallido' },
	] },
	{ name: 'fecha_pago', label: 'Fecha pago', type: 'date' },
];

export const scholarshipFields = [
	{ name: 'nombre', label: 'Nombre', required: true },
	{ name: 'porcentaje_descuento', label: 'Descuento %', type: 'number', defaultValue: 0 },
	{ name: 'descripcion', label: 'Descripcion' },
	{ name: 'estado', label: 'Estado', defaultValue: 'activo', options: commonStatusOptions },
];

export const paymentPlanFields = [
	{ name: 'nombre', label: 'Nombre', required: true },
	{ name: 'monto_cuota', label: 'Monto cuota', type: 'currency', defaultValue: 0 },
	{ name: 'cuotas', label: 'Cuotas', type: 'number', defaultValue: 1 },
	{ name: 'descripcion', label: 'Descripcion' },
	{ name: 'estado', label: 'Estado', defaultValue: 'activo', options: commonStatusOptions },
];

export const periodFields = [
	{ name: 'nombre', label: 'Nombre', required: true },
	{ name: 'fecha_inicio', label: 'Inicio', type: 'date', required: true },
	{ name: 'fecha_fin', label: 'Fin', type: 'date', required: true },
	{ name: 'estado', label: 'Estado', defaultValue: 'activo', options: commonStatusOptions },
];

export const gradebookFields = [
	{ name: 'estudiante_id', label: 'ID estudiante', required: true },
	{ name: 'inscripcion_id', label: 'ID inscripcion' },
	{ name: 'periodo_id', label: 'ID periodo' },
	{ name: 'materia', label: 'Materia', required: true },
	{ name: 'calificacion', label: 'Calificacion', type: 'number', step: '0.01', defaultValue: 0, required: true },
	{ name: 'observacion', label: 'Observacion' },
];

export const teacherSectionFields = [
	{ name: 'profesor_id', label: 'ID profesor', required: true },
	{ name: 'seccion_id', label: 'ID seccion', required: true },
];
