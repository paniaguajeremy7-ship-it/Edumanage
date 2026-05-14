import { useState, useCallback, useContext } from 'react';
import { supabase } from '../services/supabase/client.js';
import enrollmentService from '../services/enrollment/enrollmentService.js';
import quotaService from '../services/enrollment/quotaService.js';
import validationService from '../services/enrollment/validationService.js';

/**
 * Custom Hook: useEnrollment
 * Orquesta el flujo completo de inscripciones (RF 2, 4, 5, 6, 7)
 *
 * Responsabilidades:
 * - RF 2: Formularios de inscripción por nivel
 * - RF 4: Validación de requisitos por grado
 * - RF 5: Validación de cupos por sección
 * - RF 6: Preinscripción y aprobación
 * - RF 7: Creación automática de matrícula
 *
 * @returns {Object} Métodos y estado para gestionar inscripciones
 */
export const useEnrollment = () => {
	// Estado de preinscripción
	const [enrollmentData, setEnrollmentData] = useState({
		nombre: '',
		apellido: '',
		email_padre: '',
		telefono_padre: '',
		grado_id: '',
		seccion_id: '',
		periodo_id: '',
		fecha_nacimiento: '',
		comentarios: '',
	});

	const [formErrors, setFormErrors] = useState({});
	const [requirementErrors, setRequirementErrors] = useState([]);
	const [loading, setLoading] = useState(false);
	const [enrollmentList, setEnrollmentList] = useState([]);
	const [currentEnrollment, setCurrentEnrollment] = useState(null);
	const [quotaStatus, setQuotaStatus] = useState({
		available: 0,
		total: 0,
		used: 0,
	});

	/**
	 * Valida los datos del formulario de inscripción (RF 2, 4)
	 * Ejecuta validación de datos y requisitos por grado
	 */
	const validateEnrollmentForm = useCallback(async (formData) => {
		try {
			setLoading(true);

			// Validar datos del formulario
			const formValidation = validationService.validateEnrollmentFormData(formData);

			if (!formValidation.isValid) {
				setFormErrors(
					formValidation.errors.reduce((acc, err, idx) => {
						acc[`error_${idx}`] = err;
						return acc;
					}, {})
				);
				return { isValid: false };
			}

			// Validar requisitos del grado (RF 4)
			if (formData.grado_id) {
				const requirementValidation = await validationService.validateStudentRequirements(
					formData.estudiante_id || formData.email_padre, // Usar email como identificador temporal
					formData.grado_id
				);

				if (!requirementValidation.isValid) {
					setRequirementErrors(requirementValidation.missingDocuments);
					return {
						isValid: false,
						requirementsValid: false,
						missing: requirementValidation.missingDocuments,
					};
				}
			}

			setFormErrors({});
			setRequirementErrors([]);
			return { isValid: true };
		} catch (error) {
			console.error('Error validando formulario:', error);
			setFormErrors({ general: error.message });
			return { isValid: false };
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Verifica disponibilidad de cupos en una sección (RF 5)
	 */
	const checkQuotaAvailability = useCallback(async (sectionId) => {
		try {
			setLoading(true);
			const quota = await quotaService.getQuotaAvailability(sectionId);
			setQuotaStatus(quota);
			return quota.available > 0;
		} catch (error) {
			console.error('Error verificando cupo:', error);
			setQuotaStatus({ available: 0, total: 0, used: 0, error: error.message });
			return false;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Obtiene secciones disponibles para un grado y período
	 */
	const getSectionsWithAvailableQuotas = useCallback(async (gradeId, periodId) => {
		try {
			setLoading(true);
			const sections = await quotaService.getSectionsWithQuotas(gradeId, periodId);
			return sections.filter(s => s.availableQuota > 0);
		} catch (error) {
			console.error('Error obteniendo secciones:', error);
			throw error;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Actualiza los datos del formulario de inscripción
	 */
	const updateEnrollmentData = useCallback((field, value) => {
		setEnrollmentData(prev => ({
			...prev,
			[field]: value,
		}));
	}, []);

	/**
	 * Crea una preinscripción (RF 6)
	 * Ejecuta validación de cupos antes de insertar
	 */
	const submitPreEnrollment = useCallback(async (studentData) => {
		try {
			setLoading(true);

			// 1. Validar formulario completo
			const validation = await validateEnrollmentForm(studentData);
			if (!validation.isValid) {
				throw new Error(
					validation.missing
						? `Faltan documentos: ${validation.missing.map(d => d.descripcion).join(', ')}`
						: 'Los datos del formulario no son válidos'
				);
			}

			// 2. Verificar cupo disponible (RF 5)
			const hasQuota = await quotaService.validateQuotaAvailability(studentData.seccion_id);
			if (!hasQuota) {
				throw new Error('No hay cupos disponibles en esta sección');
			}

			// 3. Crear preinscripción (RF 6)
			const result = await enrollmentService.createPreEnrollment({
				estudiante_id: studentData.id || studentData.email_padre,
				seccion_id: studentData.seccion_id,
				periodo_id: studentData.periodo_id,
				grado_id: studentData.grado_id,
				comentarios: studentData.comentarios,
			});

			setCurrentEnrollment(result);
			return result;
		} catch (error) {
			console.error('Error en preinscripción:', error);
			throw error;
		} finally {
			setLoading(false);
		}
	}, [validateEnrollmentForm]);

	/**
	 * Aprueba una preinscripción y crea matrícula automáticamente (RF 7)
	 */
	const approveEnrollment = useCallback(async (enrollmentId) => {
		try {
			setLoading(true);
			const result = await enrollmentService.approveEnrollmentAndCreateMatricula(enrollmentId);

			// Actualizar estado local
			setCurrentEnrollment(prev => ({
				...prev,
				status: 'aprobada',
				matricula_id: result.matricula_id,
				numero_matricula: result.numero_matricula,
			}));

			return result;
		} catch (error) {
			console.error('Error aprobando inscripción:', error);
			throw error;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Rechaza una preinscripción
	 */
	const rejectEnrollment = useCallback(async (enrollmentId, reason) => {
		try {
			setLoading(true);
			const result = await enrollmentService.rejectEnrollment(enrollmentId, reason);
			setCurrentEnrollment(prev => ({
				...prev,
				status: 'rechazada',
			}));
			return result;
		} catch (error) {
			console.error('Error rechazando inscripción:', error);
			throw error;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Obtiene inscripciones con filtros
	 */
	const fetchEnrollments = useCallback(async (filters = {}) => {
		try {
			setLoading(true);
			const enrollments = await enrollmentService.getEnrollments(filters);
			setEnrollmentList(enrollments);
			return enrollments;
		} catch (error) {
			console.error('Error obteniendo inscripciones:', error);
			throw error;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Obtiene detalle de una inscripción específica
	 */
	const fetchEnrollmentDetail = useCallback(async (enrollmentId) => {
		try {
			setLoading(true);
			const enrollment = await enrollmentService.getEnrollmentById(enrollmentId);
			setCurrentEnrollment(enrollment);
			return enrollment;
		} catch (error) {
			console.error('Error obteniendo detalle de inscripción:', error);
			throw error;
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Escucha cambios en inscripciones en tiempo real (Supabase Realtime)
	 * Útil para actualizaciones automáticas en el dashboard
	 */
	const subscribeToEnrollmentChanges = useCallback((enrollmentId, callback) => {
		const subscription = supabase
			.from('inscripciones')
			.on('*', payload => {
				if (payload.new.id === enrollmentId) {
					callback(payload.new);
				}
			})
			.subscribe();

		return () => subscription.unsubscribe();
	}, []);

	return {
		// Estado
		enrollmentData,
		formErrors,
		requirementErrors,
		loading,
		enrollmentList,
		currentEnrollment,
		quotaStatus,

		// Métodos
		updateEnrollmentData,
		validateEnrollmentForm,
		checkQuotaAvailability,
		getSectionsWithAvailableQuotas,
		submitPreEnrollment,
		approveEnrollment,
		rejectEnrollment,
		fetchEnrollments,
		fetchEnrollmentDetail,
		subscribeToEnrollmentChanges,
	};
};

export default useEnrollment;
