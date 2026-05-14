/**
 * Servicio de Exportación
 * Utilidades para exportar datos a CSV, Excel y otros formatos
 *
 * Responsabilidades:
 * - RF 19: Exportación de matrícula
 * - RF 20: Exportación contable
 * - Generar archivos descargables desde el navegador
 *
 * Principios:
 * - Funciones puras y reutilizables
 * - Mantiene integridad de datos
 * - Manejo de caracteres especiales y codificación UTF-8
 */

/**
 * Clase de utilidades de exportación
 */
class ExportService {
	/**
	 * Exporta un array de objetos a CSV
	 * Compatible con Excel y Google Sheets
	 *
	 * @param {Array<Object>} data - Array de objetos a exportar
	 * @param {string} fileName - Nombre del archivo (sin extensión)
	 * @param {Object} [options={}] - Opciones
	 * @param {string} [options.delimiter=','] - Delimitador (`,` o `;`)
	 * @param {boolean} [options.includeHeaders=true] - Incluir encabezados
	 * @param {Array<string>} [options.columns] - Columnas a exportar (todas si no se especifica)
	 * @returns {void} Descarga archivo automáticamente
	 */
	static exportToCSV(data, fileName, options = {}) {
		const {
			delimiter = ',',
			includeHeaders = true,
			columns = null,
		} = options;

		if (!data || !Array.isArray(data) || data.length === 0) {
			throw new Error('Datos no válidos para exportar');
		}

		try {
			// 1. Determinar columnas
			const allKeys = columns || Object.keys(data[0]);

			// 2. Construir CSV
			let csv = '';

			// Agregar encabezados
			if (includeHeaders) {
				csv += allKeys.map(key => this._escapeCsvField(key)).join(delimiter) + '\n';
			}

			// Agregar filas
			csv += data
				.map(row =>
					allKeys
						.map(key => this._escapeCsvField(row[key]))
						.join(delimiter)
				)
				.join('\n');

			// 3. Crear blob y descargar
			this._downloadFile(csv, `${fileName}.csv`, 'text/csv;charset=utf-8;');
		} catch (error) {
			console.error('Error exportando CSV:', error);
			throw error;
		}
	}

	/**
	 * Exporta a Excel (.xlsx) usando SheetJS
	 * Requiere: npm install xlsx
	 *
	 * @param {Array<Object>} data - Datos a exportar
	 * @param {string} fileName - Nombre del archivo
	 * @param {Object} [options={}] - Opciones
	 * @param {string} [options.sheetName='Hoja1'] - Nombre de la pestaña
	 * @param {Object} [options.styling] - Estilos (color, formato, etc)
	 * @returns {void} Descarga archivo
	 */
	static exportToExcel(data, fileName, options = {}) {
		const { sheetName = 'Datos', styling = {} } = options;

		try {
			// Dinámicamente importar XLSX si está disponible
			if (typeof window !== 'undefined' && window.XLSX) {
				const XLSX = window.XLSX;

				// Crear workbook y worksheet
				const worksheet = XLSX.utils.json_to_sheet(data);
				const workbook = XLSX.utils.book_new();
				XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

				// Aplicar anchos de columna
				const columnWidths = this._calculateColumnWidths(data);
				worksheet['!cols'] = columnWidths;

				// Descargar
				XLSX.writeFile(workbook, `${fileName}.xlsx`);
			} else {
				console.warn('SheetJS no disponible. Usar CSV como fallback.');
				this.exportToCSV(data, fileName);
			}
		} catch (error) {
			console.error('Error exportando Excel:', error);
			throw error;
		}
	}

	/**
	 * Exporta a JSON (para sincronización o backup)
	 * Útil para exportación contable
	 *
	 * @param {Array<Object>} data - Datos
	 * @param {Object} metadata - Metadatos del reporte
	 * @param {string} fileName - Nombre del archivo
	 * @returns {void} Descarga archivo
	 */
	static exportToJSON(data, metadata, fileName) {
		try {
			const payload = {
				metadata: {
					...metadata,
					exportedAt: new Date().toISOString(),
					format: 'JSON',
					recordCount: data.length,
				},
				data,
			};

			const jsonString = JSON.stringify(payload, null, 2); // Indentado
			this._downloadFile(jsonString, `${fileName}.json`, 'application/json;charset=utf-8;');
		} catch (error) {
			console.error('Error exportando JSON:', error);
			throw error;
		}
	}

	/**
	 * Exporta a PDF (requiere library externa)
	 * Nota: Implementar con jsPDF o similar
	 *
	 * @param {Array<Object>} data - Datos a tabular
	 * @param {string} title - Título del documento
	 * @param {string} fileName - Nombre del archivo
	 * @returns {void} Descarga archivo
	 */
	static exportToPDF(data, title, fileName) {
		try {
			if (typeof window !== 'undefined' && window.jsPDF && window.autoTable) {
				const { jsPDF } = window;
				const doc = new jsPDF();

				// Título
				doc.setFontSize(16);
				doc.text(title, 14, 22);

				// Tabla
				const keys = Object.keys(data[0]);
				const rows = data.map(item =>
					keys.map(key => {
						const value = item[key];
						return typeof value === 'string' ? value.slice(0, 30) : String(value);
					})
				);

				window.autoTable(doc, {
					head: [keys],
					body: rows,
					startY: 30,
					styles: { fontSize: 9 },
					margin: { top: 10, bottom: 10, left: 10, right: 10 },
				});

				// Pie de página
				const pageCount = doc.internal.pages.length - 1;
				for (let i = 1; i <= pageCount; i++) {
					doc.setPage(i);
					doc.setFontSize(8);
					doc.text(
						`Página ${i} de ${pageCount}`,
						doc.internal.pageSize.getWidth() / 2,
						doc.internal.pageSize.getHeight() - 10,
						{ align: 'center' }
					);
				}

				doc.save(`${fileName}.pdf`);
			} else {
				console.warn('jsPDF no disponible. Exportar a CSV en su lugar.');
				this.exportToCSV(data, fileName);
			}
		} catch (error) {
			console.error('Error exportando PDF:', error);
			throw error;
		}
	}

	/**
	 * Genera un resumen visual en HTML (para email o previsualización)
	 *
	 * @param {Array<Object>} data - Datos
	 * @param {string} title - Título
	 * @param {Object} [options={}] - Opciones
	 * @returns {string} HTML formateado
	 */
	static generateHTMLReport(data, title, options = {}) {
		const { showTotals = true } = options;

		try {
			let html = `
				<!DOCTYPE html>
				<html>
				<head>
					<meta charset="utf-8">
					<style>
						body { font-family: Arial, sans-serif; margin: 20px; }
						h1 { color: #333; }
						table { border-collapse: collapse; width: 100%; margin: 20px 0; }
						th { background-color: #007bff; color: white; padding: 10px; text-align: left; }
						td { border: 1px solid #ddd; padding: 8px; }
						tr:nth-child(even) { background-color: #f9f9f9; }
						.total { font-weight: bold; background-color: #f0f0f0; }
						footer { margin-top: 20px; font-size: 12px; color: #666; }
					</style>
				</head>
				<body>
					<h1>${title}</h1>
					<p>Generado: ${new Date().toLocaleString('es-ES')}</p>
					<table>
						<thead>
							<tr>
								${Object.keys(data[0])
									.map(key => `<th>${key}</th>`)
									.join('')}
							</tr>
						</thead>
						<tbody>
							${data
								.map(
									row => `
								<tr>
									${Object.values(row)
										.map(val => `<td>${this._formatValueForHTML(val)}</td>`)
										.join('')}
								</tr>
							`
								)
								.join('')}
						</tbody>
					</table>
					<footer>
						<p>Reporte generado automáticamente por EduManage v1.0</p>
						<p>Total de registros: ${data.length}</p>
					</footer>
				</body>
				</html>
			`;

			return html;
		} catch (error) {
			console.error('Error generando HTML:', error);
			throw error;
		}
	}

	/**
	 * Escapa caracteres especiales en campos CSV
	 * @private
	 */
	static _escapeCsvField(field) {
		if (field === null || field === undefined) {
			return '';
		}

		const stringField = String(field);

		// Si contiene coma, comilla o salto de línea, envolver en comillas
		if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
			return `"${stringField.replace(/"/g, '""')}"`;
		}

		return stringField;
	}

	/**
	 * Descarga archivo en el navegador
	 * @private
	 */
	static _downloadFile(content, fileName, mimeType) {
		try {
			const blob = new Blob([content], { type: mimeType });
			const url = URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.setAttribute('href', url);
			link.setAttribute('download', fileName);
			link.style.visibility = 'hidden';
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			URL.revokeObjectURL(url);
		} catch (error) {
			console.error('Error descargando archivo:', error);
			throw error;
		}
	}

	/**
	 * Calcula anchos de columna para Excel
	 * @private
	 */
	static _calculateColumnWidths(data) {
		const keys = Object.keys(data[0]);
		return keys.map(key => {
			const maxLength = Math.max(
				key.length,
				...data.map(row => String(row[key] || '').length)
			);
			return { wch: Math.min(maxLength + 2, 50) };
		});
	}

	/**
	 * Formatea valor para HTML
	 * @private
	 */
	static _formatValueForHTML(value) {
		if (typeof value === 'number') {
			return value.toLocaleString('es-ES', {
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			});
		}
		return String(value || '');
	}
}

export default ExportService;
