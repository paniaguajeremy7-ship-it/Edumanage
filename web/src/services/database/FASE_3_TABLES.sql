/**
 * SCHEMA SQL PARA FASE 3
 * Tablas de Notificaciones, Logs y Auditoría
 *
 * Instrucciones:
 * 1. Copia este SQL
 * 2. Ve a Supabase Dashboard > SQL Editor
 * 3. Pega y ejecuta
 * 4. Verifica que se creen sin errores
 */

-- ============================================================================
-- 1. TABLA: NOTIFICACIONES (Visible en portal del usuario)
-- ============================================================================

CREATE TABLE IF NOT EXISTS notificaciones (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	usuario_id UUID NOT NULL,  -- Puede ser estudiante o padre
	titulo VARCHAR(255) NOT NULL,
	mensaje TEXT NOT NULL,
	tipo VARCHAR(50) CHECK (tipo IN ('GENERAL', 'ALERTA', 'IMPORTANTE', 'PAGO', 'MORA')),
	leida BOOLEAN DEFAULT false,
	accion_url VARCHAR(500),  -- URL a la que ir al hacer clic
	fecha_creacion TIMESTAMP DEFAULT NOW(),
	fecha_lectura TIMESTAMP,
	created_at TIMESTAMP DEFAULT NOW(),
	updated_at TIMESTAMP DEFAULT NOW()
);

-- Índices para query performance
CREATE INDEX idx_notificaciones_usuario ON notificaciones(usuario_id);
CREATE INDEX idx_notificaciones_leida ON notificaciones(leida);
CREATE INDEX idx_notificaciones_fecha ON notificaciones(fecha_creacion);

-- RLS para notificaciones
ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "usuario_ver_propias_notificaciones"
ON notificaciones FOR SELECT
USING (usuario_id = auth.uid());

CREATE POLICY "admin_ver_todas_notificaciones"
ON notificaciones FOR ALL
USING (auth.jwt() ->> 'role' = 'admin');


-- ============================================================================
-- 2. TABLA: NOTIFICACION_LOGS (Auditoría de emails y alertas)
-- ============================================================================

CREATE TABLE IF NOT EXISTS notificacion_logs (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	estudiante_id UUID REFERENCES estudiantes(id) ON DELETE CASCADE,
	tipo VARCHAR(50) NOT NULL,  -- 'EMAIL_VENCIMIENTO', 'EMAIL_RECIBO', 'SMS', etc
	destinatario VARCHAR(255) NOT NULL,  -- Email o teléfono
	concepto VARCHAR(100),  -- 'inscripcion', 'mensualidad', etc
	monto DECIMAL(10, 2),
	estado VARCHAR(50) CHECK (estado IN ('enviado', 'fallido', 'en_espera')),
	resend_message_id VARCHAR(255),  -- ID del proveedor de email
	error_mensaje TEXT,  -- Si estado = 'fallido'
	metadata JSONB,  -- Cuerpo del email, datos adjuntos, etc
	fecha_creacion TIMESTAMP DEFAULT NOW(),
	created_at TIMESTAMP DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_notificacion_logs_estudiante ON notificacion_logs(estudiante_id);
CREATE INDEX idx_notificacion_logs_tipo ON notificacion_logs(tipo);
CREATE INDEX idx_notificacion_logs_fecha ON notificacion_logs(fecha_creacion);

-- RLS
ALTER TABLE notificacion_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_ver_logs"
ON notificacion_logs FOR SELECT
USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "staff_ver_logs"
ON notificacion_logs FOR SELECT
USING (auth.jwt() ->> 'role' = 'staff');


-- ============================================================================
-- 3. TABLA: HISTORIAL_REPORTES (Para auditoría y cumplimiento)
-- ============================================================================

CREATE TABLE IF NOT EXISTS historial_reportes (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	usuario_id UUID NOT NULL,  -- Quién generó el reporte
	tipo_reporte VARCHAR(100),  -- 'PAGOS_CURSO', 'MOROSIDAD', 'MATRÍCULA', etc
	filtros JSONB,  -- Filtros aplicados
	cantidad_registros INT,
	formato_exportacion VARCHAR(50),  -- 'CSV', 'EXCEL', 'PDF', 'JSON'
	fecha_generacion TIMESTAMP DEFAULT NOW(),
	archivo_url VARCHAR(500),  -- URL al archivo generado (si se almacena)
	created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_historial_reportes_usuario ON historial_reportes(usuario_id);
CREATE INDEX idx_historial_reportes_tipo ON historial_reportes(tipo_reporte);
CREATE INDEX idx_historial_reportes_fecha ON historial_reportes(fecha_generacion);

ALTER TABLE historial_reportes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_ver_historial"
ON historial_reportes FOR SELECT
USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "staff_ver_historial"
ON historial_reportes FOR SELECT
USING (auth.jwt() ->> 'role' = 'staff');


-- ============================================================================
-- 4. VIEW: VW_ESTUDIANTES_MOROSOS (Para reportes)
-- ============================================================================

CREATE OR REPLACE VIEW vw_estudiantes_morosos AS
SELECT
	e.id AS estudiante_id,
	CONCAT(e.nombre, ' ', e.apellido) AS nombre_completo,
	e.email_padre,
	e.telefono_padre,
	sec.nombre AS seccion,
	gr.nombre AS grado,
	per.nombre AS periodo,
	cp.monto_adeudado,
	cp.fecha_vencimiento,
	(CURRENT_DATE - DATE(cp.fecha_vencimiento)) AS dias_atraso,
	(cp.monto_adeudado * 0.005 * (CURRENT_DATE - DATE(cp.fecha_vencimiento))) AS mora_estimada,
	cp.concepto,
	cp.estado
FROM cuotas_pendientes cp
	JOIN estudiantes e ON cp.estudiante_id = e.id
	LEFT JOIN matriculas m ON e.id = m.estudiante_id
	LEFT JOIN secciones sec ON m.seccion_id = sec.id
	LEFT JOIN grados gr ON sec.grado_id = gr.id
	LEFT JOIN periodos per ON m.periodo_id = per.id
WHERE cp.estado = 'pendiente'
	AND (CURRENT_DATE - DATE(cp.fecha_vencimiento)) > 0
ORDER BY dias_atraso DESC;


-- ============================================================================
-- 5. VIEW: VW_PAGOS_RESUMEN (Para dashboards)
-- ============================================================================

CREATE OR REPLACE VIEW vw_pagos_resumen AS
SELECT
	DATE(tx.fecha_pago) AS fecha,
	tx.concepto,
	COUNT(*) AS cantidad_pagos,
	SUM(tx.monto_pagado) AS total_pagado,
	SUM(tx.mora_aplicada) AS total_mora,
	SUM(tx.descuento_aplicado) AS total_descuentos,
	COUNT(DISTINCT tx.estudiante_id) AS estudiantes_unicos
FROM transacciones tx
WHERE tx.estado = 'completado'
GROUP BY DATE(tx.fecha_pago), tx.concepto
ORDER BY fecha DESC;


-- ============================================================================
-- 6. VIEW: VW_ASISTENCIA_CALIFICACIONES (Para integración RF 24)
-- ============================================================================

CREATE OR REPLACE VIEW vw_asistencia_calificaciones AS
SELECT
	e.id AS estudiante_id,
	CONCAT(e.nombre, ' ', e.apellido) AS estudiante,
	per.nombre AS periodo,
	sec.nombre AS seccion,
	gr.nombre AS grado,
	COALESCE(ast.total, 0) AS total_dias,
	COALESCE(ast.presentes, 0) AS dias_presentes,
	CASE 
		WHEN ast.total > 0 THEN ROUND((ast.presentes::DECIMAL / ast.total) * 100, 2)
		ELSE 0
	END AS porcentaje_asistencia,
	COALESCE(cal.promedio_notas, 0) AS promedio_notas,
	cal.cantidad_calificaciones,
	CASE 
		WHEN cal.promedio_notas >= 7 THEN 'APROBADO'
		WHEN cal.promedio_notas >= 5 THEN 'EN RIESGO'
		ELSE 'REPROBADO'
	END AS estado_academico
FROM estudiantes e
	LEFT JOIN matriculas m ON e.id = m.estudiante_id
	LEFT JOIN secciones sec ON m.seccion_id = sec.id
	LEFT JOIN grados gr ON sec.grado_id = gr.id
	LEFT JOIN periodos per ON m.periodo_id = per.id
	LEFT JOIN (
		SELECT
			estudiante_id,
			COUNT(*) AS total,
			SUM(CASE WHEN estado = 'presente' THEN 1 ELSE 0 END) AS presentes
		FROM asistencia
		GROUP BY estudiante_id
	) ast ON e.id = ast.estudiante_id
	LEFT JOIN (
		SELECT
			estudiante_id,
			AVG(nota_final) AS promedio_notas,
			COUNT(*) AS cantidad_calificaciones
		FROM calificaciones
		GROUP BY estudiante_id
	) cal ON e.id = cal.estudiante_id
WHERE m.estado = 'activa';


-- ============================================================================
-- 7. FUNCIÓN: Generar alerta automática para estudiantes morosos
-- ============================================================================

CREATE OR REPLACE FUNCTION generar_alerta_morosidad()
RETURNS TABLE(enviadas INT, fallidas INT) AS $$
DECLARE
	v_moroso RECORD;
	v_enviadas INT := 0;
	v_fallidas INT := 0;
BEGIN
	-- Iterar sobre estudiantes morosos (más de 5 días)
	FOR v_moroso IN
		SELECT DISTINCT
			e.id,
			e.nombre,
			e.email_padre,
			SUM(cp.monto_adeudado) AS total_adeudado,
			MAX(cp.fecha_vencimiento) AS fecha_vencimiento
		FROM cuotas_pendientes cp
			JOIN estudiantes e ON cp.estudiante_id = e.id
		WHERE cp.estado = 'pendiente'
			AND (CURRENT_DATE - DATE(cp.fecha_vencimiento)) >= 5
		GROUP BY e.id, e.nombre, e.email_padre
	LOOP
		BEGIN
			-- Insertar en notificación_logs (simulación de envío)
			INSERT INTO notificacion_logs (
				estudiante_id, tipo, destinatario, concepto, monto, estado
			) VALUES (
				v_moroso.id,
				'EMAIL_VENCIMIENTO',
				v_moroso.email_padre,
				'mensualidad',
				v_moroso.total_adeudado,
				'enviado'
			);

			v_enviadas := v_enviadas + 1;
		EXCEPTION WHEN OTHERS THEN
			v_fallidas := v_fallidas + 1;
		END;
	END LOOP;

	RETURN QUERY SELECT v_enviadas, v_fallidas;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================================
-- 8. TRIGGER: Registrar cuando se marca una notificación como leída
-- ============================================================================

CREATE OR REPLACE FUNCTION on_notificacion_leida()
RETURNS TRIGGER AS $$
BEGIN
	IF NEW.leida = true AND OLD.leida = false THEN
		NEW.fecha_lectura = NOW();
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notificacion_leida ON notificaciones;
CREATE TRIGGER trigger_notificacion_leida
	BEFORE UPDATE ON notificaciones
	FOR EACH ROW
	EXECUTE FUNCTION on_notificacion_leida();


-- ============================================================================
-- 9. PERMISOS Y POLÍTICAS FINALES
-- ============================================================================

-- Permitir que staff vea notificaciones de sus estudiantes
CREATE POLICY "staff_ver_notificaciones_estudiantes"
ON notificaciones FOR SELECT
USING (
	auth.jwt() ->> 'role' = 'staff'
	OR usuario_id = auth.uid()
);


-- Tabla de auditoría JSONB para transacciones (ya existente)
-- Solo agregar campos si no existen
ALTER TABLE transacciones
ADD COLUMN IF NOT EXISTS detalles_calculo JSONB,
ADD COLUMN IF NOT EXISTS mora_aplicada DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS descuento_aplicado DECIMAL(10, 2) DEFAULT 0;


-- ============================================================================
-- 10. TRIGGER: Registrar cambios en transacciones (Auditoría)
-- ============================================================================

CREATE OR REPLACE FUNCTION log_transaccion_cambios()
RETURNS TRIGGER AS $$
BEGIN
	INSERT INTO auditoria (tabla, operacion, registro_id, usuario_id, cambios, fecha)
	VALUES (
		'transacciones',
		TG_OP,
		COALESCE(NEW.id, OLD.id),
		auth.uid(),
		row_to_json(NEW),
		NOW()
	);
	RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_audit_transacciones ON transacciones;
CREATE TRIGGER trigger_audit_transacciones
	AFTER INSERT OR UPDATE ON transacciones
	FOR EACH ROW
	EXECUTE FUNCTION log_transaccion_cambios();


-- ============================================================================
-- 11. ÍNDICES ADICIONALES PARA PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_transacciones_estudiante_fecha
ON transacciones(estudiante_id, fecha_pago DESC);

CREATE INDEX IF NOT EXISTS idx_transacciones_estado
ON transacciones(estado);

CREATE INDEX IF NOT EXISTS idx_cuotas_pendientes_estudiante
ON cuotas_pendientes(estudiante_id);

CREATE INDEX IF NOT EXISTS idx_cuotas_pendientes_vencimiento
ON cuotas_pendientes(fecha_vencimiento);

CREATE INDEX IF NOT EXISTS idx_matriculas_periodo
ON matriculas(periodo_id);


-- ============================================================================
-- EJEMPLO: Consulta para obtener estudiantes morosos de un grado
-- ============================================================================

/*
SELECT *
FROM vw_estudiantes_morosos
WHERE grado = '10° Grado'
	AND dias_atraso > 5
ORDER BY mora_estimada DESC;
*/


-- ============================================================================
-- EJEMPLO: Activar alertas automáticas (ejecutar manualmente o con cron)
-- ============================================================================

/*
SELECT * FROM generar_alerta_morosidad();
-- Resultado: enviadas | fallidas
-- Ejemplo: 15 | 2
*/
