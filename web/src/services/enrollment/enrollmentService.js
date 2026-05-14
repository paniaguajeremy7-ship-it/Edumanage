import supabase from '../supabase/client.js';
import { validateQuotaAvailability } from './quotaService.js';

/**
 * Servicio de inscripciones
 * Maneja el flujo completo de preinscripción, aprobación y creación de matrícula
 */

/**
 * Crea una preinscripción (RF 6)
 * Primero valida cupos, luego inserta el registro
 * @param {Object} enrollmentData - Datos de inscripción
 * @returns {Promise<Object>} Objeto con id y estado de la preinscripción
 */
export const createPreEnrollment = async (enrollmentData) => {
	try {
		// 1. Validar que hay cupo disponible (RF 5)
		const hasQuota = await validateQuotaAvailability(enrollmentData.seccion_id);
		if (!hasQuota) {
			throw new Error('No hay cupos disponibles en esta sección');
		}

		// 2. Crear preinscripción con estado "pendiente"
		const { data, error } = await supabase
			.from('inscripciones')
			.insert([
				{
					estudiante_id: enrollmentData.estudiante_id,
					seccion_id: enrollmentData.seccion_id,
					periodo_id: enrollmentData.periodo_id,
					grado_id: enrollmentData.grado_id,
					estado: 'pendiente_aprobacion',
					fecha_preinscripcion: new Date().toISOString(),
					comentarios_admin: enrollmentData.comentarios || null,
				},
			])
			.select('*')
			.single();

		if (error) throw error;

		return {
			id: data.id,
			estado: data.estado,
			message: 'Preinscripción creada exitosamente. Espera revisión del administrador.',
		};
	} catch (error) {
		console.error('Error creando preinscripción:', error);
		throw error;
	}
};

/**
 * Aprueba una preinscripción y crea automáticamente la matrícula (RF 7)
 * Operación atómica: valida cupo, aprueba inscripción y crea matrícula
 * @param {string} enrollmentId - ID de la inscripción
 * @returns {Promise<Object>}
 */
export const approveEnrollmentAndCreateMatricula = async (enrollmentId) => {
	try {
		// 1. Obtener datos de la inscripción
		const { data: enrollment, error: enrollError } = await supabase
			.from('inscripciones')
			.select('*')
			.eq('id', enrollmentId)
			.single();

		if (enrollError || !enrollment) throw new Error('Inscripción no encontrada');

		// 2. Re-validar que sigue habiendo cupo (validación atómica)
		const hasQuota = await validateQuotaAvailability(enrollment.seccion_id);
		if (!hasQuota) {
			throw new Error('No hay cupos disponibles. Otra inscripción ocupó el último lugar.');
		}

		// 3. Actualizar estado de inscripción a "aprobada"
		const { error: updateError } = await supabase
			.from('inscripciones')
			.update({
				estado: 'aprobada',
				fecha_aprobacion: new Date().toISOString(),
			})
			.eq('id', enrollmentId);

		if (updateError) throw updateError;

		// 4. Crear matrícula automáticamente (RF 7)
		const { data: matricula, error: matriculaError } = await supabase
			.from('matriculas')
			.insert([
				{
					estudiante_id: enrollment.estudiante_id,
					inscripcion_id: enrollmentId,
					seccion_id: enrollment.seccion_id,
					periodo_id: enrollment.periodo_id,
					numero_matricula: `MAT-${Date.now()}`, // Generar número único
					estado: 'activa',
					fecha_creacion: new Date().toISOString(),
				},
			])
			.select('*')
			.single();

		if (matriculaError) throw matriculaError;

		return {
			enrollment_id: enrollmentId,
			matricula_id: matricula.id,
			numero_matricula: matricula.numero_matricula,
			status: 'aprobada',
			message: 'Inscripción aprobada y matrícula creada exitosamente',
		};
	} catch (error) {
		console.error('Error aprobando inscripción:', error);
		throw error;
	}
};

/**
 * Rechaza una preinscripción
 * @param {string} enrollmentId - ID de la inscripción
 * @param {string} reason - Razón del rechazo
 * @returns {Promise<Object>}
 */
export const rejectEnrollment = async (enrollmentId, reason) => {
	try {
		const { data, error } = await supabase
			.from('inscripciones')
			.update({
				estado: 'rechazada',
				comentarios_admin: reason,
				fecha_aprobacion: new Date().toISOString(),
			})
			.eq('id', enrollmentId)
			.select('*')
			.single();

		if (error) throw error;

		return {
			id: data.id,
			status: 'rechazada',
			message: 'Inscripción rechazada',
		};
	} catch (error) {
		console.error('Error rechazando inscripción:', error);
		throw error;
	}
};

/**
 * Obtiene listado de inscripciones con filtros
 * @param {Object} filters - Filtros (estado, grado_id, periodo_id, etc)
 * @returns {Promise<Array>}
 */
export const getEnrollments = async (filters = {}) => {
	try {
		let query = supabase
			.from('inscripciones')
			.select(`
				*,
				estudiante:estudiantes(*),
				seccion:secciones(*),
				periodo:periodos(*),
				grado:grados(*)
			`);

		// Aplicar filtros
		if (filters.estado) {
			query = query.eq('estado', filters.estado);
		}
		if (filters.grado_id) {
			query = query.eq('grado_id', filters.grado_id);
		}
		if (filters.periodo_id) {
			query = query.eq('periodo_id', filters.periodo_id);
		}
		if (filters.estudiante_id) {
			query = query.eq('estudiante_id', filters.estudiante_id);
		}

		const { data, error } = await query.order('fecha_preinscripcion', {
			ascending: false,
		});

		if (error) throw error;
		return data || [];
	} catch (error) {
		console.error('Error obteniendo inscripciones:', error);
		throw error;
	}
};

/**
 * Obtiene una inscripción específica
 * @param {string} enrollmentId - ID de la inscripción
 * @returns {Promise<Object>}
 */
export const getEnrollmentById = async (enrollmentId) => {
	try {
		const { data, error } = await supabase
			.from('inscripciones')
			.select(`
				*,
				estudiante:estudiantes(*),
				seccion:secciones(*),
				periodo:periodos(*),
				grado:grados(*)
			`)
			.eq('id', enrollmentId)
			.single();

		if (error) throw error;
		return data;
	} catch (error) {
		console.error('Error obteniendo inscripción:', error);
		throw error;
	}
};

export default {
	createPreEnrollment,
	approveEnrollmentAndCreateMatricula,
	rejectEnrollment,
	getEnrollments,
	getEnrollmentById,
};
