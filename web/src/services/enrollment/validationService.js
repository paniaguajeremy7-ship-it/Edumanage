import supabase from '../supabase/client.js';

/**
 * Servicio de validación de requisitos de inscripción
 * Valida requisitos por grado, documentos y estado del estudiante
 */

/**
 * Obtiene los requisitos de un grado
 * @param {string} gradeId - ID del grado
 * @returns {Promise<Array>} Arreglo de requisitos
 */
export const getGradeRequirements = async (gradeId) => {
	try {
		const { data, error } = await supabase
			.from('requisitos_grado')
			.select('*')
			.eq('grado_id', gradeId)
			.eq('activo', true);

		if (error) throw error;
		return data || [];
	} catch (error) {
		console.error('Error obteniendo requisitos de grado:', error);
		throw error;
	}
};

/**
 * Valida que un estudiante cumpla todos los requisitos
 * @param {string} studentId - ID del estudiante
 * @param {string} gradeId - ID del grado
 * @returns {Promise<Object>} { isValid: boolean, missingDocuments: Array }
 */
export const validateStudentRequirements = async (studentId, gradeId) => {
	try {
		// Obtener requisitos del grado
		const requirements = await getGradeRequirements(gradeId);

		if (!requirements.length) {
			return { isValid: true, missingDocuments: [] };
		}

		// Obtener documentos del estudiante
		const { data: documents, error: docError } = await supabase
			.from('documentos_estudiante')
			.select('tipo_documento, archivo_url, estado')
			.eq('estudiante_id', studentId)
			.eq('estado', 'aprobado');

		if (docError) throw docError;

		// Comparar requisitos con documentos
		const documentTypes = documents?.map(d => d.tipo_documento) || [];
		const missingDocuments = requirements.filter(
			req => !documentTypes.includes(req.tipo_documento)
		);

		return {
			isValid: missingDocuments.length === 0,
			missingDocuments: missingDocuments.map(d => ({
				tipo: d.tipo_documento,
				descripcion: d.descripcion,
			})),
		};
	} catch (error) {
		console.error('Error validando requisitos:', error);
		throw error;
	}
};

/**
 * Valida datos del formulario de inscripción
 * @param {Object} formData - Datos del formulario
 * @returns {Object} { isValid: boolean, errors: Array<string> }
 */
export const validateEnrollmentFormData = (formData) => {
	const errors = [];

	// Validación de campos requeridos
	if (!formData.nombre?.trim()) {
		errors.push('El nombre del estudiante es requerido');
	}

	if (!formData.apellido?.trim()) {
		errors.push('El apellido del estudiante es requerido');
	}

	if (!formData.email_padre?.trim()) {
		errors.push('El correo del padre es requerido');
	} else if (!isValidEmail(formData.email_padre)) {
		errors.push('El correo del padre no es válido');
	}

	if (!formData.telefono_padre?.trim()) {
		errors.push('El teléfono del padre es requerido');
	}

	if (!formData.grado_id) {
		errors.push('Debes seleccionar un grado');
	}

	if (!formData.periodo_id) {
		errors.push('Debes seleccionar un período');
	}

	if (!formData.fecha_nacimiento) {
		errors.push('La fecha de nacimiento es requerida');
	}

	// Validar que el estudiante no sea mayor de edad requerida
	const maxAge = 25; // Límite arbitrario, ajusta según reglas de negocio
	const age = calculateAge(new Date(formData.fecha_nacimiento));
	if (age > maxAge) {
		errors.push(`El estudiante no debe ser mayor de ${maxAge} años`);
	}

	return {
		isValid: errors.length === 0,
		errors,
	};
};

/**
 * Valida que no exista inscripción duplicada
 * @param {string} studentId - ID del estudiante
 * @param {string} periodId - ID del período
 * @returns {Promise<boolean>} true si es duplicada, false si no
 */
export const checkDuplicateEnrollment = async (studentId, periodId) => {
	try {
		const { data, error } = await supabase
			.from('inscripciones')
			.select('id')
			.eq('estudiante_id', studentId)
			.eq('periodo_id', periodId)
			.eq('estado', 'aprobada');

		if (error) throw error;
		return data?.length > 0;
	} catch (error) {
		console.error('Error verificando inscripción duplicada:', error);
		throw error;
	}
};

/**
 * Validador de email
 * @param {string} email
 * @returns {boolean}
 */
const isValidEmail = (email) => {
	const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	return regex.test(email);
};

/**
 * Calcula edad desde fecha de nacimiento
 * @param {Date} birthDate
 * @returns {number}
 */
const calculateAge = (birthDate) => {
	const today = new Date();
	let age = today.getFullYear() - birthDate.getFullYear();
	const monthDifference = today.getMonth() - birthDate.getMonth();

	if (
		monthDifference < 0 ||
		(monthDifference === 0 && today.getDate() < birthDate.getDate())
	) {
		age--;
	}

	return age;
};

export default {
	getGradeRequirements,
	validateStudentRequirements,
	validateEnrollmentFormData,
	checkDuplicateEnrollment,
};
