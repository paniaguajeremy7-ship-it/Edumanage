/**
 * POLÍTICAS DE ROW LEVEL SECURITY (RLS) PARA SUPABASE
 * 
 * Seguridad (RF 21): Control por roles
 * - ADMIN: Acceso total (CRUD en todas las tablas)
 * - STAFF: Lectura y escritura en transacciones y reportes (no elimina)
 * - PADRE: Solo ve datos de sus hijos y sus propias transacciones
 * 
 * Instrucciones:
 * 1. Copia el SQL de la sección correspondiente
 * 2. Ve a Supabase Dashboard > SQL Editor
 * 3. Pega y ejecuta el código
 * 4. Verifica que no haya errores
 * 
 * IMPORTANTE: Asegúrate que auth.jwt() devuelva el claim 'role'
 * en tu token (configurable en Supabase Authentication)
 */

-- ============================================================================
-- 1. HABILITAR RLS EN TABLAS
-- ============================================================================

ALTER TABLE estudiantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE transacciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuotas_pendientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE matriculas ENABLE ROW LEVEL SECURITY;
ALTER TABLE inscripciones ENABLE ROW LEVEL SECURITY;


-- ============================================================================
-- 2. TABLA: ESTUDIANTES
-- ============================================================================

-- Admin: acceso total
CREATE POLICY "admin_estudiantes_all"
ON estudiantes
FOR ALL
USING (auth.jwt() ->> 'role' = 'admin')
WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- Staff: puede leer estudiantes
CREATE POLICY "staff_estudiantes_select"
ON estudiantes
FOR SELECT
USING (auth.jwt() ->> 'role' = 'staff');

-- Padres: solo ven sus datos (si tienen cuenta de estudiante)
-- Este caso es complejo, se asume que existe tabla "padres_estudiantes"
CREATE POLICY "padre_ver_propios_datos"
ON estudiantes
FOR SELECT
USING (
	id IN (
		SELECT estudiante_id 
		FROM padres_estudiantes 
		WHERE padre_email = auth.email()
	)
);


-- ============================================================================
-- 3. TABLA: TRANSACCIONES (CRÍTICA)
-- ============================================================================

-- Admin: acceso total
CREATE POLICY "admin_transacciones_all"
ON transacciones
FOR ALL
USING (auth.jwt() ->> 'role' = 'admin')
WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- Staff: puede ver y crear transacciones, pero no eliminar
CREATE POLICY "staff_transacciones_select"
ON transacciones
FOR SELECT
USING (auth.jwt() ->> 'role' = 'staff');

CREATE POLICY "staff_transacciones_insert"
ON transacciones
FOR INSERT
WITH CHECK (auth.jwt() ->> 'role' = 'staff');

CREATE POLICY "staff_transacciones_update"
ON transacciones
FOR UPDATE
USING (auth.jwt() ->> 'role' = 'staff')
WITH CHECK (auth.jwt() ->> 'role' = 'staff');

-- Padres: solo ven transacciones de sus hijos
CREATE POLICY "padre_transacciones_ver_propios_hijos"
ON transacciones
FOR SELECT
USING (
	estudiante_id IN (
		SELECT estudiante_id 
		FROM padres_estudiantes 
		WHERE padre_email = auth.email()
	)
);

-- Padres: pueden crear transacciones para sus hijos (pagos)
CREATE POLICY "padre_transacciones_pagar_propios_hijos"
ON transacciones
FOR INSERT
WITH CHECK (
	estudiante_id IN (
		SELECT estudiante_id 
		FROM padres_estudiantes 
		WHERE padre_email = auth.email()
	)
	AND estado = 'completado' -- Asegurar que es un pago válido
);


-- ============================================================================
-- 4. TABLA: CUOTAS PENDIENTES
-- ============================================================================

-- Admin: acceso total
CREATE POLICY "admin_cuotas_pendientes_all"
ON cuotas_pendientes
FOR ALL
USING (auth.jwt() ->> 'role' = 'admin')
WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- Staff: puede leer y actualizar
CREATE POLICY "staff_cuotas_pendientes_select"
ON cuotas_pendientes
FOR SELECT
USING (auth.jwt() ->> 'role' = 'staff');

CREATE POLICY "staff_cuotas_pendientes_update"
ON cuotas_pendientes
FOR UPDATE
USING (auth.jwt() ->> 'role' = 'staff')
WITH CHECK (auth.jwt() ->> 'role' = 'staff');

-- Padres: solo ven cuotas pendientes de sus hijos
CREATE POLICY "padre_cuotas_pendientes_ver"
ON cuotas_pendientes
FOR SELECT
USING (
	estudiante_id IN (
		SELECT estudiante_id 
		FROM padres_estudiantes 
		WHERE padre_email = auth.email()
	)
);


-- ============================================================================
-- 5. TABLA: MATRÍCULAS
-- ============================================================================

-- Admin: acceso total
CREATE POLICY "admin_matriculas_all"
ON matriculas
FOR ALL
USING (auth.jwt() ->> 'role' = 'admin')
WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- Staff: puede leer y actualizar
CREATE POLICY "staff_matriculas_select"
ON matriculas
FOR SELECT
USING (auth.jwt() ->> 'role' = 'staff');

CREATE POLICY "staff_matriculas_update"
ON matriculas
FOR UPDATE
USING (auth.jwt() ->> 'role' = 'staff')
WITH CHECK (auth.jwt() ->> 'role' = 'staff');

-- Padres: solo ven matrículas de sus hijos
CREATE POLICY "padre_matriculas_ver"
ON matriculas
FOR SELECT
USING (
	estudiante_id IN (
		SELECT estudiante_id 
		FROM padres_estudiantes 
		WHERE padre_email = auth.email()
	)
);


-- ============================================================================
-- 6. TABLA: INSCRIPCIONES
-- ============================================================================

-- Admin: acceso total
CREATE POLICY "admin_inscripciones_all"
ON inscripciones
FOR ALL
USING (auth.jwt() ->> 'role' = 'admin')
WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- Staff: puede leer, crear y actualizar inscripciones
CREATE POLICY "staff_inscripciones_select"
ON inscripciones
FOR SELECT
USING (auth.jwt() ->> 'role' = 'staff');

CREATE POLICY "staff_inscripciones_insert"
ON inscripciones
FOR INSERT
WITH CHECK (auth.jwt() ->> 'role' = 'staff');

CREATE POLICY "staff_inscripciones_update"
ON inscripciones
FOR UPDATE
USING (auth.jwt() ->> 'role' = 'staff')
WITH CHECK (auth.jwt() ->> 'role' = 'staff');

-- Padres: pueden ver y crear preinscripciones para sus hijos
CREATE POLICY "padre_inscripciones_ver"
ON inscripciones
FOR SELECT
USING (
	estudiante_id IN (
		SELECT estudiante_id 
		FROM padres_estudiantes 
		WHERE padre_email = auth.email()
	)
);

CREATE POLICY "padre_inscripciones_preinscribir"
ON inscripciones
FOR INSERT
WITH CHECK (
	estudiante_id IN (
		SELECT estudiante_id 
		FROM padres_estudiantes 
		WHERE padre_email = auth.email()
	)
	AND estado = 'pendiente_aprobacion' -- Solo pueden crear preinscripciones
);


-- ============================================================================
-- 7. VALIDACIÓN Y TESTING
-- ============================================================================

/*
Para verificar que las políticas funcionan correctamente, ejecuta estos tests:

-- Test 1: Admin puede ver todas las transacciones
SET JWT TO (SELECT encode(jsonb_build_object('role', 'admin')::text::bytea, 'base64'));
SELECT * FROM transacciones;

-- Test 2: Padre solo ve transacciones de sus hijos
SET JWT TO (SELECT encode(jsonb_build_object('role', 'padre', 'email', 'padre@example.com')::text::bytea, 'base64'));
SELECT * FROM transacciones;

-- Test 3: Intento de acceso no autorizado debe fallar
SET JWT TO (SELECT encode(jsonb_build_object('role', 'padre', 'email', 'otro@example.com')::text::bytea, 'base64'));
SELECT * FROM transacciones WHERE estudiante_id = 'id-de-otro-estudiante'; -- Debe retornar 0 filas
*/


-- ============================================================================
-- 8. TABLA ADICIONAL: PADRES_ESTUDIANTES (necesaria para RLS)
-- ============================================================================

/*
Crear esta tabla si no existe. Liga a padres con sus estudiantes.

CREATE TABLE padres_estudiantes (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	padre_email VARCHAR(255) NOT NULL, -- email del padre en auth
	estudiante_id UUID REFERENCES estudiantes(id) ON DELETE CASCADE,
	relacion VARCHAR(50) -- 'padre', 'madre', 'tutor', etc
	created_at TIMESTAMP DEFAULT NOW(),
	UNIQUE(padre_email, estudiante_id)
);

-- Habilitar RLS en esta tabla también
ALTER TABLE padres_estudiantes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_padres_estudiantes_all"
ON padres_estudiantes
FOR ALL
USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "padre_ver_propios_vinculos"
ON padres_estudiantes
FOR SELECT
USING (padre_email = auth.email());
*/

-- ============================================================================
-- 9. NOTA IMPORTANTE: CONFIGURAR CLAIMS EN AUTH
-- ============================================================================

/*
En Supabase, el claim 'role' debe estar configurado en el JWT.
Pasos para hacerlo:

1. Ve a Authentication > Policies
2. En "Custom Claims", agrega:
   {
     "role": "admin" // o "staff" o "padre"
   }

3. Alternativa: Usar Auth Trigger para asignar roles automáticamente:

CREATE FUNCTION set_user_role()
RETURNS TRIGGER AS $$
BEGIN
  -- Asigna rol basado en email domain o tabla de usuarios
  UPDATE auth.users
  SET raw_app_meta_data = jsonb_set(
    COALESCE(raw_app_meta_data, '{}'),
    '{role}',
    CASE 
      WHEN NEW.email LIKE '%@admin.com' THEN '"admin"'
      WHEN NEW.email LIKE '%@staff.com' THEN '"staff"'
      ELSE '"padre"'
    END
  )
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION set_user_role();
*/
