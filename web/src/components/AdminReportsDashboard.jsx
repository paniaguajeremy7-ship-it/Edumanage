import { useState, useEffect } from 'react';
import useReports from '../hooks/useReports.js';

/**
 * Componente: AdminReportsDashboard
 * Panel administrativo para generar y exportar reportes
 * 
 * Implementa: RF 16, 17, 19, 20
 */
export const AdminReportsDashboard = () => {
	const {
		reportePagos,
		reporteMorosidad,
		reporteMatricula,
		reporteContable,
		loading,
		exporting,
		error,
		successMessage,
		fetchReportePagos,
		fetchReporteMorosidad,
		fetchReporteMatricula,
		fetchReporteContable,
		exportToCSV,
		exportToExcel,
		exportToJSON,
	} = useReports();

	// Estado de filtros
	const [activeTab, setActiveTab] = useState('pagos'); // 'pagos', 'morosidad', 'matricula', 'contable'
	const [filters, setFilters] = useState({
		gradoId: '',
		periodoId: '',
		dateFrom: '',
		dateTo: '',
	});

	/**
	 * Generar reporte según pestaña activa
	 */
	const handleGenerarReporte = async () => {
		try {
			switch (activeTab) {
				case 'pagos':
					await fetchReportePagos(filters);
					break;
				case 'morosidad':
					await fetchReporteMorosidad(filters);
					break;
				case 'matricula':
					await fetchReporteMatricula(filters);
					break;
				case 'contable':
					await fetchReporteContable(filters);
					break;
				default:
					break;
			}
		} catch (err) {
			console.error('Error:', err);
		}
	};

	/**
	 * Exportar reporte actual
	 */
	const handleExportar = (formato) => {
		let datos, nombre;

		switch (activeTab) {
			case 'pagos':
				datos = reportePagos?.details || [];
				nombre = `Reporte_Pagos_${new Date().toISOString().split('T')[0]}`;
				break;
			case 'morosidad':
				datos = reporteMorosidad?.details || [];
				nombre = `Reporte_Morosidad_${new Date().toISOString().split('T')[0]}`;
				break;
			case 'matricula':
				datos = reporteMatricula?.data || [];
				nombre = `Reporte_Matricula_${new Date().toISOString().split('T')[0]}`;
				break;
			case 'contable':
				datos = reporteContable?.data || [];
				nombre = `Reporte_Contable_${new Date().toISOString().split('T')[0]}`;
				break;
			default:
				return;
		}

		if (!datos || datos.length === 0) {
			alert('No hay datos para exportar');
			return;
		}

		try {
			if (formato === 'csv') {
				exportToCSV(datos, nombre);
			} else if (formato === 'excel') {
				exportToExcel(datos, nombre);
			} else if (formato === 'json') {
				exportToJSON(datos, { reportType: activeTab }, nombre);
			}
		} catch (err) {
			alert(`Error exportando: ${err.message}`);
		}
	};

	// Decidir qué reporte mostrar
	const reporte = {
		pagos: reportePagos,
		morosidad: reporteMorosidad,
		matricula: reporteMatricula,
		contable: reporteContable,
	}[activeTab];

	return (
		<div className="max-w-7xl mx-auto p-6">
			<h1 className="text-3xl font-bold mb-8">Centro de Reportes</h1>

			{/* Mensajes */}
			{error && (
				<div className="mb-4 p-4 bg-red-100 text-red-700 rounded">
					{error}
				</div>
			)}
			{successMessage && (
				<div className="mb-4 p-4 bg-green-100 text-green-700 rounded">
					{successMessage}
				</div>
			)}

			{/* Tabs */}
			<div className="flex gap-2 mb-6 border-b">
				{[
					{ id: 'pagos', label: 'Pagos por Curso' },
					{ id: 'morosidad', label: 'Morosidad' },
					{ id: 'matricula', label: 'Matrícula' },
					{ id: 'contable', label: 'Contable' },
				].map(tab => (
					<button
						key={tab.id}
						onClick={() => setActiveTab(tab.id)}
						className={`px-4 py-2 font-medium ${
							activeTab === tab.id
								? 'text-blue-600 border-b-2 border-blue-600'
								: 'text-gray-600 hover:text-blue-600'
						}`}
					>
						{tab.label}
					</button>
				))}
			</div>

			{/* Filtros */}
			<div className="bg-white p-6 rounded-lg shadow mb-6">
				<h2 className="text-lg font-semibold mb-4">Filtros</h2>
				<div className="grid grid-cols-4 gap-4">
					<input
						type="text"
						placeholder="ID Grado"
						value={filters.gradoId}
						onChange={(e) =>
							setFilters({ ...filters, gradoId: e.target.value })
						}
						className="px-3 py-2 border rounded"
					/>
					<input
						type="text"
						placeholder="ID Período"
						value={filters.periodoId}
						onChange={(e) =>
							setFilters({ ...filters, periodoId: e.target.value })
						}
						className="px-3 py-2 border rounded"
					/>
					<input
						type="date"
						value={filters.dateFrom}
						onChange={(e) =>
							setFilters({ ...filters, dateFrom: e.target.value })
						}
						className="px-3 py-2 border rounded"
					/>
					<input
						type="date"
						value={filters.dateTo}
						onChange={(e) =>
							setFilters({ ...filters, dateTo: e.target.value })
						}
						className="px-3 py-2 border rounded"
					/>
				</div>
				<button
					onClick={handleGenerarReporte}
					disabled={loading}
					className="mt-4 px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
				>
					{loading ? 'Generando...' : 'Generar Reporte'}
				</button>
			</div>

			{/* Resumen */}
			{reporte && (
				<div className="bg-white p-6 rounded-lg shadow mb-6">
					<h2 className="text-lg font-semibold mb-4">Resumen</h2>
					<div className="grid grid-cols-4 gap-4">
						{activeTab === 'pagos' && (
							<>
								<div className="p-3 bg-blue-50 rounded">
									<p className="text-sm text-gray-600">Total Pagado</p>
									<p className="text-2xl font-bold">
										${reporte.summary?.totalPagado.toFixed(2)}
									</p>
								</div>
								<div className="p-3 bg-green-50 rounded">
									<p className="text-sm text-gray-600">Estudiantes</p>
									<p className="text-2xl font-bold">
										{reporte.summary?.totalEstudiantes}
									</p>
								</div>
							</>
						)}
						{activeTab === 'morosidad' && (
							<>
								<div className="p-3 bg-red-50 rounded">
									<p className="text-sm text-gray-600">Morosos</p>
									<p className="text-2xl font-bold">
										{reporte.metadata?.totalMorosos}
									</p>
								</div>
								<div className="p-3 bg-orange-50 rounded">
									<p className="text-sm text-gray-600">Total Adeudado</p>
									<p className="text-2xl font-bold">
										${reporte.summary?.totalAdeudado.toFixed(2)}
									</p>
								</div>
								<div className="p-3 bg-yellow-50 rounded">
									<p className="text-sm text-gray-600">Mora Estimada</p>
									<p className="text-2xl font-bold">
										${reporte.summary?.totalMoraEstimada.toFixed(2)}
									</p>
								</div>
							</>
						)}
						{activeTab === 'matricula' && (
							<div className="p-3 bg-purple-50 rounded">
								<p className="text-sm text-gray-600">Matriculados</p>
								<p className="text-2xl font-bold">
									{reporte.metadata?.totalRecords}
								</p>
							</div>
						)}
						{activeTab === 'contable' && (
							<>
								<div className="p-3 bg-green-50 rounded">
									<p className="text-sm text-gray-600">Total Débito</p>
									<p className="text-2xl font-bold">
										${reporte.metadata?.totalDebito.toFixed(2)}
									</p>
								</div>
								<div className="p-3 bg-red-50 rounded">
									<p className="text-sm text-gray-600">Total Crédito</p>
									<p className="text-2xl font-bold">
										${reporte.metadata?.totalCredito.toFixed(2)}
									</p>
								</div>
							</>
						)}
					</div>
				</div>
			)}

			{/* Botones de exportación */}
			{reporte && (
				<div className="bg-white p-6 rounded-lg shadow mb-6">
					<h2 className="text-lg font-semibold mb-4">Exportar</h2>
					<div className="flex gap-3">
						<button
							onClick={() => handleExportar('csv')}
							disabled={exporting}
							className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
						>
							📊 CSV
						</button>
						<button
							onClick={() => handleExportar('excel')}
							disabled={exporting}
							className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
						>
							📈 Excel
						</button>
						<button
							onClick={() => handleExportar('json')}
							disabled={exporting}
							className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:bg-gray-400"
						>
							⚙️ JSON
						</button>
					</div>
				</div>
			)}

			{/* Tabla de datos */}
			{reporte && (reporte.details || reporte.data) && (
				<div className="bg-white p-6 rounded-lg shadow overflow-x-auto">
					<h2 className="text-lg font-semibold mb-4">Datos</h2>
					<table className="w-full text-sm">
						<thead className="bg-gray-100">
							<tr>
								{Object.keys((reporte.details || reporte.data)[0] || {}).map(
									(key) => (
										<th key={key} className="px-3 py-2 text-left font-semibold">
											{key}
										</th>
									)
								)}
							</tr>
						</thead>
						<tbody>
							{(reporte.details || reporte.data)
								?.slice(0, 10)
								.map((row, idx) => (
									<tr key={idx} className="border-t hover:bg-gray-50">
										{Object.values(row).map((val, i) => (
											<td key={i} className="px-3 py-2">
												{typeof val === 'number'
													? val.toLocaleString('es-ES', {
														minimumFractionDigits: 0,
														maximumFractionDigits: 2,
													})
													: String(val)}
											</td>
										))}
									</tr>
								))}
						</tbody>
					</table>
					{(reporte.details || reporte.data)?.length > 10 && (
						<p className="text-sm text-gray-600 mt-4">
							Mostrando 10 de {(reporte.details || reporte.data).length} registros
						</p>
					)}
				</div>
			)}
		</div>
	);
};

export default AdminReportsDashboard;
