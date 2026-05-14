/**
 * Servicio de Reportes Administrativos
 * Genera reportes financieros, académicos y de auditoría
 *
 * Responsabilidades:
 * - RF 16: Reporte de pagos por curso
 * - RF 17: Reporte de morosidad
 * - RF 19: Exportación de matrícula
 * - RF 20: Exportación contable
 * - RF 24: Integración con asistencia/calificaciones
 *
 * Principios:
 * - Métodos estáticos para facilitar testing
 * - Datos limpios y estructurados
 * - Filtros flexibles
 * - Compatible con exportación CSV/Excel
 */

import supabase from '../supabase/client.js';

/**
 * Clase de Reportes
 * Todos los métodos son estáticos para facilitar composición e inyección de dependencias
 */
class ReportService {
	/**
	 * RF 16: Genera reporte de pagos agrupados por curso
	 * Retorna: total pagado, cantidad de estudiantes, desglose por concepto
	 *
	 * @param {Object} filters - Filtros opcionales
	 * @param {string} [filters.gradoId] - ID del grado/curso
	 * @param {string} [filters.periodoId] - ID del período
	 * @param {Date} [filters.dateFrom] - Fecha inicial
	 * @param {Date} [filters.dateTo] - Fecha final
	 * @returns {Promise<Object>} Reporte estructurado
	 */
	static async getReportePagosPorCurso(filters = {}) {
		try {
			// 1. Construir query base
			let query = supabase
				.from('transacciones')
				.select(`
					*,
					estudiante:estudiantes(
						id,
						nombre,
						apellido,
						matricula:matriculas(
							seccion_id,
							seccion:secciones(
								nombre,
								grado_id,
								grado:grados(nombre)
							)
						)
					)
				`)
				.eq('estado', 'completado'); // Solo pagos completados

			// 2. Aplicar filtros
			if (filters.gradoId) {
				query = query.eq('estudiante.matricula.seccion.grado_id', filters.gradoId);
			}

			if (filters.periodoId) {
				query = query.eq('estudiante.matricula.periodo_id', filters.periodoId);
			}

			if (filters.dateFrom) {
				query = query.gte(
					'fecha_pago',
					new Date(filters.dateFrom).toISOString()
				);
			}

			if (filters.dateTo) {
				query = query.lte(
					'fecha_pago',
					new Date(filters.dateTo).toISOString()
				);
			}

			const { data: transactions, error } = await query.order('fecha_pago', {
				ascending: false,
			});

			if (error) throw error;

			// 3. Agrupar y compilar estadísticas
			const reportData = {
				metadata: {
					generatedAt: new Date(),
					filters,
					totalRecords: transactions.length,
				},
				summary: {
					totalPagado: 0,
					totalEstudiantes: new Set(),
					conceptosTotales: {},
					promediosPorGrado: {},
				},
				byGrade: {},
				details: [],
			};

			// 4. Procesar transacciones
			transactions.forEach(txn => {
				const gradoNombre = txn.estudiante?.matricula?.[0]?.seccion?.grado?.nombre || 'N/A';
				const monto = txn.monto_pagado || 0;
				const concepto = txn.concepto || 'Otro';

				// Totales generales
				reportData.summary.totalPagado += monto;
				reportData.summary.totalEstudiantes.add(txn.estudiante_id);

				// Por concepto
				if (!reportData.summary.conceptosTotales[concepto]) {
					reportData.summary.conceptosTotales[concepto] = 0;
				}
				reportData.summary.conceptosTotales[concepto] += monto;

				// Por grado
				if (!reportData.byGrade[gradoNombre]) {
					reportData.byGrade[gradoNombre] = {
						totalPagado: 0,
						estudiantes: new Set(),
						transacciones: [],
					};
				}
				reportData.byGrade[gradoNombre].totalPagado += monto;
				reportData.byGrade[gradoNombre].estudiantes.add(txn.estudiante_id);
				reportData.byGrade[gradoNombre].transacciones.push({
					estudiante: `${txn.estudiante?.nombre} ${txn.estudiante?.apellido}`,
					monto: monto,
					concepto,
					fecha: txn.fecha_pago,
				});

				// Detalle para exportar
				reportData.details.push({
					Estudiante: `${txn.estudiante?.nombre} ${txn.estudiante?.apellido}`,
					Grado: gradoNombre,
					Concepto: concepto,
					Monto: monto,
					FechaPago: new Date(txn.fecha_pago).toLocaleDateString('es-ES'),
					Recibo: txn.id.slice(0, 8).toUpperCase(),
				});
			});

			// 5. Convertir Sets a arrays y calcular promedios
			reportData.summary.totalEstudiantes = reportData.summary.totalEstudiantes.size;

			Object.keys(reportData.byGrade).forEach(grado => {
				const gradoData = reportData.byGrade[grado];
				gradoData.cantidadEstudiantes = gradoData.estudiantes.size;
				gradoData.promedioPorEstudiante = Math.round(
					(gradoData.totalPagado / gradoData.cantidadEstudiantes) * 100
				) / 100;
				delete gradoData.estudiantes;
			});

			// 6. Redondear montos
			reportData.summary.totalPagado = Math.round(reportData.summary.totalPagado * 100) / 100;

			return reportData;
		} catch (error) {
			console.error('Error generando reporte de pagos:', error);
			throw new Error(`No se pudo generar reporte: ${error.message}`);
		}
	}

	/**
	 * RF 17: Genera reporte de morosidad
	 * Retorna lista de estudiantes con cuotas vencidas/atrasadas
	 *
	 * @param {Object} filters - Filtros opcionales
	 * @param {string} [filters.gradoId] - ID del grado
	 * @param {number} [filters.diasAtraso=0] - Mínimo días de atraso
	 * @returns {Promise<Array>} Lista de estudiantes morosos
	 */
	static async getReporteMorosidad(filters = {}) {
		try {
			const { diasAtraso = 0, gradoId = null } = filters;
			const today = new Date();
			today.setHours(0, 0, 0, 0);

			// 1. Obtener cuotas pendientes
			let query = supabase
				.from('cuotas_pendientes')
				.select(`
					*,
					estudiante:estudiantes(
						id,
						nombre,
						apellido,
						email_padre,
						telefono_padre,
						matricula:matriculas(
							seccion_id,
							seccion:secciones(
								nombre,
								grado_id,
								grado:grados(nombre)
							)
						)
					)
				`)
				.eq('estado', 'pendiente');

			if (gradoId) {
				query = query.eq('estudiante.matricula.grado_id', gradoId);
			}

			const { data: cuotas, error } = await query;

			if (error) throw error;

			// 2. Filtrar por atraso y compilar datos
			const morosos = cuotas
				.map(cuota => {
					const fechaVencimiento = new Date(cuota.fecha_vencimiento);
					const diasAtrasoReal = Math.floor(
						(today - fechaVencimiento) / (1000 * 60 * 60 * 24)
					);

					if (diasAtrasoReal < diasAtraso) return null;

					return {
						// Identificación
						EstudianteID: cuota.estudiante_id,
						Estudiante: `${cuota.estudiante?.nombre} ${cuota.estudiante?.apellido}`,
						Grado: cuota.estudiante?.matricula?.[0]?.seccion?.grado?.nombre || 'N/A',
						Seccion: cuota.estudiante?.matricula?.[0]?.seccion?.nombre || 'N/A',

						// Contacto
						EmailPadre: cuota.estudiante?.email_padre || 'N/A',
						TelefonoPadre: cuota.estudiante?.telefono_padre || 'N/A',

						// Deuda
						Concepto: cuota.concepto || 'Mensualidad',
						MontoAdeudado: cuota.monto_adeudado,
						FechaVencimiento: new Date(cuota.fecha_vencimiento).toLocaleDateString('es-ES'),
						DiasAtraso: diasAtrasoReal,
						MoraEstimada: Math.round(
							cuota.monto_adeudado * 0.005 * diasAtrasoReal * 100
						) / 100, // 0.5% diario
					};
				})
				.filter(item => item !== null)
				.sort((a, b) => b.DiasAtraso - a.DiasAtraso); // Mayor atraso primero

			// 3. Compilar resumen
			const resumen = {
				metadata: {
					generatedAt: new Date(),
					filters,
					totalMorosos: morosos.length,
				},
				summary: {
					totalAdeudado: morosos.reduce((sum, m) => sum + m.MontoAdeudado, 0),
					totalMoraEstimada: morosos.reduce((sum, m) => sum + m.MoraEstimada, 0),
					morosoPorGrado: {},
				},
				details: morosos,
			};

			// Resumen por grado
			morosos.forEach(moroso => {
				if (!resumen.summary.morosoPorGrado[moroso.Grado]) {
					resumen.summary.morosoPorGrado[moroso.Grado] = {
						cantidad: 0,
						totalAdeudado: 0,
					};
				}
				resumen.summary.morosoPorGrado[moroso.Grado].cantidad += 1;
				resumen.summary.morosoPorGrado[moroso.Grado].totalAdeudado += moroso.MontoAdeudado;
			});

			// Redondear
			resumen.summary.totalAdeudado = Math.round(resumen.summary.totalAdeudado * 100) / 100;
			resumen.summary.totalMoraEstimada = Math.round(resumen.summary.totalMoraEstimada * 100) / 100;

			return resumen;
		} catch (error) {
			console.error('Error generando reporte de morosidad:', error);
			throw new Error(`No se pudo generar reporte de morosidad: ${error.message}`);
		}
	}

	/**
	 * RF 19: Genera reporte de matrícula exportable
	 * Retorna lista de estudiantes inscritos con todos sus datos
	 *
	 * @param {Object} filters - Filtros
	 * @param {string} [filters.gradoId] - ID del grado
	 * @param {string} [filters.periodoId] - ID del período
	 * @returns {Promise<Array>} Datos formateados para exportar
	 */
	static async getReporteMatricula(filters = {}) {
		try {
			let query = supabase
				.from('matriculas')
				.select(`
					*,
					estudiante:estudiantes(
						nombre,
						apellido,
						email_padre,
						telefono_padre,
						fecha_nacimiento
					),
					seccion:secciones(
						nombre,
						grado:grados(nombre),
						docente
					),
					periodo:periodos(nombre)
				`)
				.eq('estado', 'activa');

			if (filters.gradoId) {
				query = query.eq('seccion.grado_id', filters.gradoId);
			}

			if (filters.periodoId) {
				query = query.eq('periodo_id', filters.periodoId);
			}

			const { data: matriculas, error } = await query.order('seccion.nombre', {
				ascending: true,
			});

			if (error) throw error;

			// Formatear para exportación
			const exportData = matriculas.map((mat, idx) => ({
				'#': idx + 1,
				'Número de Matrícula': mat.numero_matricula,
				'Nombre': mat.estudiante?.nombre || 'N/A',
				'Apellido': mat.estudiante?.apellido || 'N/A',
				'Grado': mat.seccion?.grado?.nombre || 'N/A',
				'Sección': mat.seccion?.nombre || 'N/A',
				'Docente': mat.seccion?.docente || 'N/A',
				'Período': mat.periodo?.nombre || 'N/A',
				'Fecha Nacimiento': mat.estudiante?.fecha_nacimiento
					? new Date(mat.estudiante.fecha_nacimiento).toLocaleDateString('es-ES')
					: 'N/A',
				'Email Padre': mat.estudiante?.email_padre || 'N/A',
				'Teléfono Padre': mat.estudiante?.telefono_padre || 'N/A',
				'Estado': mat.estado,
				'Fecha Creación': new Date(mat.fecha_creacion).toLocaleDateString('es-ES'),
			}));

			return {
				metadata: {
					generatedAt: new Date(),
					filters,
					totalRecords: exportData.length,
				},
				data: exportData,
			};
		} catch (error) {
			console.error('Error generando reporte de matrícula:', error);
			throw error;
		}
	}

	/**
	 * RF 20: Genera reporte contable para auditoría
	 * Estructura de asientos contables (debe integrarse con contador)
	 *
	 * @param {Object} filters - Filtros
	 * @returns {Promise<Array>} Asientos contables formateados
	 */
	static async getReporteContable(filters = {}) {
		try {
			const { dateFrom, dateTo } = filters;

			// 1. Obtener todas las transacciones completadas
			let query = supabase
				.from('transacciones')
				.select('*')
				.eq('estado', 'completado');

			if (dateFrom) {
				query = query.gte('fecha_pago', new Date(dateFrom).toISOString());
			}

			if (dateTo) {
				query = query.lte('fecha_pago', new Date(dateTo).toISOString());
			}

			const { data: transactions, error } = await query.order('fecha_pago', {
				ascending: true,
			});

			if (error) throw error;

			// 2. Generar asientos contables (formato débito/crédito)
			const asientos = [];
			let numeroAsiento = 1;

			transactions.forEach(txn => {
				const fecha = new Date(txn.fecha_pago);

				// Asiento contable: DÉBITO Caja, CRÉDITO Ingresos
				asientos.push({
					'N° Asiento': numeroAsiento++,
					'Fecha': fecha.toLocaleDateString('es-ES'),
					'Concepto': txn.concepto === 'inscripcion' ? '1105' : '4105', // Cuentas contables
					'Descripción': this._getConceptoContable(txn.concepto),
					'Débito': txn.monto_pagado, // Entrada de dinero
					'Crédito': 0,
					'Referencia': txn.id.slice(0, 8),
				});

				// Asiento para mora (si aplica)
				if (txn.mora_aplicada && txn.mora_aplicada > 0) {
					asientos.push({
						'N° Asiento': numeroAsiento++,
						'Fecha': fecha.toLocaleDateString('es-ES'),
						'Concepto': '4220', // Ingresos por mora
						'Descripción': 'Ingreso por Mora',
						'Débito': txn.mora_aplicada,
						'Crédito': 0,
						'Referencia': `${txn.id.slice(0, 8)}-MORA`,
					});
				}

				// Asiento para descuentos (si aplica)
				if (txn.descuento_aplicado && txn.descuento_aplicado > 0) {
					asientos.push({
						'N° Asiento': numeroAsiento++,
						'Fecha': fecha.toLocaleDateString('es-ES'),
						'Concepto': '4310', // Descuentos y becas
						'Descripción': 'Descuento/Beca Aplicado',
						'Débito': 0,
						'Crédito': txn.descuento_aplicado,
						'Referencia': `${txn.id.slice(0, 8)}-DESC`,
					});
				}
			});

			// 3. Resumen contable
			const totalDebito = asientos.reduce((sum, a) => sum + a.Débito, 0);
			const totalCredito = asientos.reduce((sum, a) => sum + a.Crédito, 0);

			return {
				metadata: {
					generatedAt: new Date(),
					filters,
					totalAsientos: asientos.length,
					totalDebito: Math.round(totalDebito * 100) / 100,
					totalCredito: Math.round(totalCredito * 100) / 100,
					diferencia: Math.round((totalDebito - totalCredito) * 100) / 100,
				},
				data: asientos,
			};
		} catch (error) {
			console.error('Error generando reporte contable:', error);
			throw error;
		}
	}

	/**
	 * RF 24: Obtiene datos académicos (asistencia + calificaciones)
	 * Para cruzar con datos de pagos
	 *
	 * @param {string} studentId - ID del estudiante
	 * @param {string} periodoId - ID del período
	 * @returns {Promise<Object>} Datos académicos completos
	 */
	static async getReporteAcademico(studentId, periodoId) {
		try {
			// 1. Obtener asistencia
			const { data: asistencia, error: asError } = await supabase
				.from('asistencia')
				.select('*')
				.eq('estudiante_id', studentId);

			if (asError && asError.code !== 'PGRST116') throw asError;

			// 2. Obtener calificaciones
			const { data: calificaciones, error: calError } = await supabase
				.from('calificaciones')
				.select('*')
				.eq('estudiante_id', studentId)
				.eq('periodo_id', periodoId);

			if (calError && calError.code !== 'PGRST116') throw calError;

			// 3. Compilar estadísticas
			const asistenciaTotal = asistencia?.length || 0;
			const asistenciasPresentes = asistencia?.filter(a => a.estado === 'presente').length || 0;
			const porcentajeAsistencia = asistenciaTotal > 0
				? Math.round((asistenciasPresentes / asistenciaTotal) * 100)
				: 0;

			const notaPromedio = calificaciones?.length > 0
				? Math.round(
					(calificaciones.reduce((sum, c) => sum + (c.nota_final || 0), 0) /
						calificaciones.length) * 100
				) / 100
				: 0;

			return {
				metadata: {
					estudiante_id: studentId,
					periodo_id: periodoId,
					consultedAt: new Date(),
				},
				asistencia: {
					total: asistenciaTotal,
					presentes: asistenciasPresentes,
					ausentes: asistenciaTotal - asistenciasPresentes,
					porcentaje: porcentajeAsistencia,
				},
				calificaciones: {
					promedio: notaPromedio,
					cantidad: calificaciones?.length || 0,
					detalles: calificaciones || [],
				},
				data: {
					asistencia,
					calificaciones,
				},
			};
		} catch (error) {
			console.error('Error generando reporte académico:', error);
			throw error;
		}
	}

	/**
	 * Mapeo de concepto a cuenta contable
	 * @private
	 */
	static _getConceptoContable(concepto) {
		const mapping = {
			'inscripcion': 'Ingresos por Inscripción',
			'mensualidad': 'Ingresos por Mensualidad',
			'matricula': 'Ingresos por Arancel',
			'otro': 'Otro Ingreso',
		};
		return mapping[concepto] || 'Ingreso sin clasificar';
	}
}

export default ReportService;
