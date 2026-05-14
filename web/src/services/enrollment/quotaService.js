import supabase from '../supabase/client.js';

/**
 * Servicio de gestión de cupos
 * Responsable de validar disponibilidad de cupos en secciones
 */

/**
 * Obtiene los cupos disponibles de una sección
 * @param {string} sectionId - ID de la sección
 * @returns {Promise<Object>} { available: number, total: number, used: number }
 */
export const getQuotaAvailability = async (sectionId) => {
	try {
		// Obtener información de la sección y sus cupos
		const { data, error } = await supabase
			.from('secciones_cupos')
			.select(`
				id,
				limite_cupo,
				inscritos:inscripciones(count)
			`)
			.eq('id_seccion', sectionId)
			.single();

		if (error) throw error;

		const total = data.limite_cupo;
		const used = data.inscritos?.[0]?.count || 0;
		const available = total - used;

		return {
			available: Math.max(0, available),
			total,
			used,
			sectionId,
		};
	} catch (error) {
		console.error('Error obteniendo disponibilidad de cupos:', error);
		throw new Error(`No se pudo obtener cupos de sección: ${error.message}`);
	}
};

/**
 * Valida si hay cupo disponible de forma atómica
 * @param {string} sectionId - ID de la sección
 * @returns {Promise<boolean>} true si hay cupo, false en caso contrario
 */
export const validateQuotaAvailability = async (sectionId) => {
	try {
		const quota = await getQuotaAvailability(sectionId);
		return quota.available > 0;
	} catch (error) {
		console.error('Error validando cupo:', error);
		throw error;
	}
};

/**
 * Obtiene múltiples secciones con información de cupos
 * @param {string} gradeId - ID del grado
 * @param {string} periodId - ID del período
 * @returns {Promise<Array>}
 */
export const getSectionsWithQuotas = async (gradeId, periodId) => {
	try {
		const { data, error } = await supabase
			.from('secciones')
			.select(`
				id,
				nombre,
				docente,
				grado_id,
				periodo_id,
				secciones_cupos!inner(
					limite_cupo,
					inscritos:inscripciones(count)
				)
			`)
			.eq('grado_id', gradeId)
			.eq('periodo_id', periodId)
			.eq('secciones_cupos.disponible', true);

		if (error) throw error;

		return data.map(section => ({
			...section,
			availableQuota: section.secciones_cupos?.limite_cupo - (section.secciones_cupos?.inscritos?.[0]?.count || 0),
		}));
	} catch (error) {
		console.error('Error obteniendo secciones con cupos:', error);
		throw error;
	}
};

export default {
	getQuotaAvailability,
	validateQuotaAvailability,
	getSectionsWithQuotas,
};
