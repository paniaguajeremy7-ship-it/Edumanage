import { useState, useEffect } from 'react';
import useReports from '../hooks/useReports.js';

/**
 * Componente: NotificationsCenter
 * Centro de notificaciones en tiempo real
 * 
 * Implementa: RF 18 (notificaciones por vencimiento)
 */
export const NotificationsCenter = ({ usuarioId }) => {
	const {
		loading,
		error,
		fetchNotificacionesNoLeidas,
		marcarNotificacionComoLeida,
	} = useReports();

	const [notificaciones, setNotificaciones] = useState([]);
	const [expandedId, setExpandedId] = useState(null);

	// Cargar notificaciones al montar el componente
	useEffect(() => {
		cargarNotificaciones();

		// Polling cada 30 segundos
		const interval = setInterval(cargarNotificaciones, 30000);
		return () => clearInterval(interval);
	}, [usuarioId]);

	const cargarNotificaciones = async () => {
		try {
			const data = await fetchNotificacionesNoLeidas(usuarioId, 20);
			setNotificaciones(data);
		} catch (err) {
			console.error('Error cargando notificaciones:', err);
		}
	};

	const handleMarcarLeida = async (id) => {
		try {
			await marcarNotificacionComoLeida(id);
			setNotificaciones(
				notificaciones.filter(n => n.id !== id)
			);
		} catch (err) {
			console.error('Error marcando como leída:', err);
		}
	};

	const getTipoColor = (tipo) => {
		switch (tipo) {
			case 'ALERTA':
				return 'bg-red-50 border-l-4 border-red-500';
			case 'IMPORTANTE':
				return 'bg-yellow-50 border-l-4 border-yellow-500';
			case 'PAGO':
				return 'bg-blue-50 border-l-4 border-blue-500';
			case 'MORA':
				return 'bg-orange-50 border-l-4 border-orange-500';
			default:
				return 'bg-gray-50 border-l-4 border-gray-500';
		}
	};

	const getTipoIcon = (tipo) => {
		switch (tipo) {
			case 'ALERTA':
				return '⚠️';
			case 'IMPORTANTE':
				return '🔔';
			case 'PAGO':
				return '💳';
			case 'MORA':
				return '📅';
			default:
				return 'ℹ️';
		}
	};

	return (
		<div className="max-w-2xl mx-auto">
			<div className="bg-white rounded-lg shadow">
				{/* Header */}
				<div className="p-4 border-b flex justify-between items-center">
					<h2 className="text-lg font-bold">
						Notificaciones {notificaciones.length > 0 && (
							<span className="bg-red-500 text-white rounded-full w-6 h-6 inline-flex items-center justify-center text-xs ml-2">
								{notificaciones.length}
							</span>
						)}
					</h2>
					{notificaciones.length > 0 && (
						<button
							onClick={() => {
								notificaciones.forEach(n => handleMarcarLeida(n.id));
							}}
							className="text-sm text-blue-600 hover:text-blue-800"
						>
							Marcar todo como leído
						</button>
					)}
				</div>

				{/* Lista de notificaciones */}
				<div className="max-h-96 overflow-y-auto">
					{loading && (
						<div className="p-8 text-center text-gray-500">
							Cargando notificaciones...
						</div>
					)}

					{error && (
						<div className="p-4 bg-red-100 text-red-700">
							Error: {error}
						</div>
					)}

					{notificaciones.length === 0 && !loading && (
						<div className="p-8 text-center text-gray-500">
							No tienes notificaciones por el momento
						</div>
					)}

					{notificaciones.map(notif => (
						<div
							key={notif.id}
							className={`${getTipoColor(notif.tipo)} p-4 border-b cursor-pointer hover:bg-opacity-75 transition`}
							onClick={() => setExpandedId(expandedId === notif.id ? null : notif.id)}
						>
							{/* Resumen */}
							<div className="flex items-start justify-between">
								<div className="flex items-start gap-3 flex-1">
									<span className="text-2xl mt-1">
										{getTipoIcon(notif.tipo)}
									</span>
									<div className="flex-1">
										<h3 className="font-semibold text-gray-800">
											{notif.titulo}
										</h3>
										<p className="text-sm text-gray-600 mt-1 line-clamp-2">
											{notif.mensaje}
										</p>
										<p className="text-xs text-gray-500 mt-2">
											{new Date(notif.fecha_creacion).toLocaleString(
												'es-ES',
												{
													year: 'numeric',
													month: 'short',
													day: 'numeric',
													hour: '2-digit',
													minute: '2-digit',
												}
											)}
										</p>
									</div>
								</div>

								{/* Acciones */}
								<button
									onClick={(e) => {
										e.stopPropagation();
										handleMarcarLeida(notif.id);
									}}
									className="text-gray-400 hover:text-gray-600 text-2xl"
									title="Marcar como leído"
								>
									×
								</button>
							</div>

							{/* Detalles expandidos */}
							{expandedId === notif.id && (
								<div className="mt-4 p-4 bg-white rounded border-t">
									<p className="text-gray-700">{notif.mensaje}</p>
									{notif.accion_url && (
										<a
											href={notif.accion_url}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-block mt-3 px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
										>
											Ver Detalles →
										</a>
									)}
								</div>
							)}
						</div>
					))}
				</div>

				{/* Footer */}
				{notificaciones.length > 0 && (
					<div className="p-4 bg-gray-50 text-center border-t">
						<button
							onClick={cargarNotificaciones}
							className="text-sm text-blue-600 hover:text-blue-800"
						>
							Actualizar
						</button>
					</div>
				)}
			</div>
		</div>
	);
};

/**
 * Componente: MorosidadAlert
 * Banner de alerta para estudiantes en mora
 * 
 * Implementa: RF 18 (alertas visuales)
 */
export const MorosidadAlert = ({ diasAtraso, montoAdeudado, moraEstimada }) => {
	if (!diasAtraso || diasAtraso <= 0) {
		return null; // No mostrar si no está en mora
	}

	const urgencia = diasAtraso > 30 ? 'critical' : diasAtraso > 15 ? 'high' : 'medium';

	const styleMap = {
		critical: 'bg-red-100 border-l-4 border-red-600',
		high: 'bg-orange-100 border-l-4 border-orange-600',
		medium: 'bg-yellow-100 border-l-4 border-yellow-600',
	};

	return (
		<div className={`${styleMap[urgencia]} p-4 mb-4 rounded`}>
			<div className="flex items-start gap-3">
				<span className="text-3xl">
					{urgencia === 'critical' ? '🚨' : urgencia === 'high' ? '⚠️' : '📌'}
				</span>
				<div>
					<h3 className="font-bold text-gray-800">
						{diasAtraso} día{diasAtraso !== 1 ? 's' : ''} en atraso
					</h3>
					<p className="text-sm text-gray-700 mt-1">
						Deuda: <strong>${montoAdeudado.toLocaleString('es-ES', {
							minimumFractionDigits: 2,
						})}</strong>
						{moraEstimada > 0 && (
							<> + Mora: ${moraEstimada.toLocaleString('es-ES', {
								minimumFractionDigits: 2,
							})}</>
						)}
					</p>
					<p className="text-xs text-gray-600 mt-2">
						Por favor realiza el pago cuanto antes para evitar cancelación de
						matriculación.
					</p>
					<a
						href="/pagos"
						className="inline-block mt-3 px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700"
					>
						Realizar Pago →
					</a>
				</div>
			</div>
		</div>
	);
};

export default NotificationsCenter;
