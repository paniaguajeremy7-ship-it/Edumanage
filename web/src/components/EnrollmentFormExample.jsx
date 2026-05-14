import { useState } from 'react';
import useEnrollment from '../hooks/useEnrollment.js';

/**
 * Componente de ejemplo: EnrollmentForm
 * Demuestra cómo usar el hook useEnrollment en un formulario real
 *
 * Este es un componente de referencia que implementa RF 2, 4, 5, 6, 7
 */

export const EnrollmentFormExample = ({ onSuccess }) => {
	const {
		enrollmentData,
		formErrors,
		requirementErrors,
		loading,
		quotaStatus,
		updateEnrollmentData,
		validateEnrollmentForm,
		checkQuotaAvailability,
		getSectionsWithAvailableQuotas,
		submitPreEnrollment,
	} = useEnrollment();

	const [sections, setSections] = useState([]);
	const [showRequirements, setShowRequirements] = useState(false);
	const [successMessage, setSuccessMessage] = useState('');

	/**
	 * Cuando selecciona grado y período, obtiene secciones con cupo disponible
	 */
	const handleGradeAndPeriodChange = async () => {
		try {
			if (enrollmentData.grado_id && enrollmentData.periodo_id) {
				const availableSections = await getSectionsWithAvailableQuotas(
					enrollmentData.grado_id,
					enrollmentData.periodo_id
				);
				setSections(availableSections);
			}
		} catch (error) {
			alert(`Error: ${error.message}`);
		}
	};

	/**
	 * Cuando selecciona sección, verifica disponibilidad de cupo
	 */
	const handleSectionChange = async (sectionId) => {
		updateEnrollmentData('seccion_id', sectionId);
		try {
			await checkQuotaAvailability(sectionId);
		} catch (error) {
			alert(`Error: ${error.message}`);
		}
	};

	/**
	 * Envía la preinscripción
	 */
	const handleSubmit = async (e) => {
		e.preventDefault();

		try {
			// Validar datos completos
			const validation = await validateEnrollmentForm(enrollmentData);
			if (!validation.isValid) {
				setShowRequirements(true);
				return;
			}

			// Enviar preinscripción
			const result = await submitPreEnrollment(enrollmentData);

			setSuccessMessage(
				`✓ Preinscripción exitosa. Tu número de referencia es: ${result.id}`
			);

			// Limpiar formulario
			setTimeout(() => {
				if (onSuccess) onSuccess(result);
			}, 2000);
		} catch (error) {
			alert(`Error: ${error.message}`);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-6 p-6 bg-white rounded-lg shadow">
			<h2 className="text-2xl font-bold mb-6">Formulario de Inscripción</h2>

			{/* Mensajes de éxito */}
			{successMessage && (
				<div className="p-4 bg-green-100 text-green-700 rounded">
					{successMessage}
				</div>
			)}

			{/* Errores del formulario */}
			{Object.keys(formErrors).length > 0 && (
				<div className="p-4 bg-red-100 text-red-700 rounded">
					<h3 className="font-bold mb-2">Por favor corrige los siguientes errores:</h3>
					<ul>
						{Object.entries(formErrors).map(([key, error]) => (
							<li key={key}>• {error}</li>
						))}
					</ul>
				</div>
			)}

			{/* Errores de requisitos */}
			{requirementErrors.length > 0 && showRequirements && (
				<div className="p-4 bg-yellow-100 text-yellow-800 rounded">
					<h3 className="font-bold mb-2">Documentos faltantes:</h3>
					<ul>
						{requirementErrors.map((req, idx) => (
							<li key={idx}>• {req.descripcion}</li>
						))}
					</ul>
				</div>
			)}

			{/* Datos del estudiante */}
			<fieldset className="space-y-4">
				<legend className="text-lg font-semibold">Información del Estudiante</legend>

				<div className="grid grid-cols-2 gap-4">
					<input
						type="text"
						placeholder="Nombre"
						value={enrollmentData.nombre}
						onChange={e => updateEnrollmentData('nombre', e.target.value)}
						className="px-3 py-2 border rounded"
						required
					/>
					<input
						type="text"
						placeholder="Apellido"
						value={enrollmentData.apellido}
						onChange={e => updateEnrollmentData('apellido', e.target.value)}
						className="px-3 py-2 border rounded"
						required
					/>
				</div>

				<input
					type="date"
					value={enrollmentData.fecha_nacimiento}
					onChange={e => updateEnrollmentData('fecha_nacimiento', e.target.value)}
					className="w-full px-3 py-2 border rounded"
					required
				/>
			</fieldset>

			{/* Datos del padre/tutor */}
			<fieldset className="space-y-4">
				<legend className="text-lg font-semibold">Información del Padre/Tutor</legend>

				<input
					type="email"
					placeholder="Correo electrónico"
					value={enrollmentData.email_padre}
					onChange={e => updateEnrollmentData('email_padre', e.target.value)}
					className="w-full px-3 py-2 border rounded"
					required
				/>

				<input
					type="tel"
					placeholder="Teléfono"
					value={enrollmentData.telefono_padre}
					onChange={e => updateEnrollmentData('telefono_padre', e.target.value)}
					className="w-full px-3 py-2 border rounded"
					required
				/>
			</fieldset>

			{/* Selección de grado y período */}
			<fieldset className="space-y-4">
				<legend className="text-lg font-semibold">Académico</legend>

				<div className="grid grid-cols-2 gap-4">
					<select
						value={enrollmentData.grado_id}
						onChange={e => {
							updateEnrollmentData('grado_id', e.target.value);
							handleGradeAndPeriodChange();
						}}
						className="px-3 py-2 border rounded"
						required
					>
						<option value="">Selecciona Grado</option>
						{/* Aquí irían los grados desde la BD */}
					</select>

					<select
						value={enrollmentData.periodo_id}
						onChange={e => {
							updateEnrollmentData('periodo_id', e.target.value);
							handleGradeAndPeriodChange();
						}}
						className="px-3 py-2 border rounded"
						required
					>
						<option value="">Selecciona Período</option>
						{/* Aquí irían los períodos desde la BD */}
					</select>
				</div>
			</fieldset>

			{/* Selección de sección con cupo */}
			{sections.length > 0 && (
				<fieldset className="space-y-4">
					<legend className="text-lg font-semibold">Sección</legend>

					<select
						value={enrollmentData.seccion_id}
						onChange={e => handleSectionChange(e.target.value)}
						className="w-full px-3 py-2 border rounded"
						required
					>
						<option value="">Selecciona Sección</option>
						{sections.map(section => (
							<option key={section.id} value={section.id}>
								{section.nombre} - {section.availableQuota} cupo(s) disponible(s)
							</option>
						))}
					</select>

					{/* Estado de cupos */}
					{quotaStatus.available !== undefined && (
						<div className="p-3 bg-blue-50 rounded text-sm">
							<p>Cupos: <strong>{quotaStatus.available}</strong> disponibles de <strong>{quotaStatus.total}</strong></p>
						</div>
					)}
				</fieldset>
			)}

			{/* Comentarios opcionales */}
			<textarea
				placeholder="Comentarios adicionales (opcional)"
				value={enrollmentData.comentarios}
				onChange={e => updateEnrollmentData('comentarios', e.target.value)}
				className="w-full px-3 py-2 border rounded h-24"
			/>

			{/* Botón de envío */}
			<button
				type="submit"
				disabled={loading}
				className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
			>
				{loading ? 'Procesando...' : 'Enviar Preinscripción'}
			</button>
		</form>
	);
};

export default EnrollmentFormExample;
