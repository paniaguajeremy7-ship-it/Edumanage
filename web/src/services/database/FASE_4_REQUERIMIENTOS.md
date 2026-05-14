# FASE 4: ROLES AVANZADOS, AUDITORÍA Y CIERRE DEL PROYECTO
**Especificación de Requerimientos y Entregables**

---

## 📋 TABLA DE CONTENIDOS

1. [Resumen de Fase 4](#resumen)
2. [Requerimientos Técnicos](#requisitos-tecnicos)
3. [Requerimientos Documentales](#requisitos-documentales)
4. [Implementación Detallada](#implementacion)
5. [Archivos a Entregar](#entregables)
6. [Cronograma](#cronograma)
7. [Criterios de Aceptación](#criterios)

---

## RESUMEN DE FASE 4 {#resumen}

**Propósito**: Cerrar el proyecto con funcionalidades avanzadas, auditoría integral y documentación profesional.

**Objetivos**:
1. ✓ Implementar roles granulares (no solo admin/staff/padre)
2. ✓ Auditoría completa de todas las operaciones
3. ✓ Gestión de cierre de ciclo escolar
4. ✓ Generación de documentos finales (README, Manuales, etc)
5. ✓ Testing e integración final
6. ✓ Plan de deployment a producción

**Alcance**: 
- 4-5 servicios nuevos
- 3-4 componentes avanzados
- 2-3 tablas/vistas SQL
- 4 documentos profesionales
- Plan de DevOps

**Duración Estimada**: 1-2 sesiones

---

## REQUERIMIENTOS TÉCNICOS {#requisitos-tecnicos}

### T1: Sistema de Roles Avanzados

#### Objetivo
Ampliar de 3 roles (admin, staff, padre) a un sistema granular de permisos.

#### Diseño

**Nuevos Roles**:
```javascript
const ROLES = {
  ADMIN: {
    id: 'admin',
    name: 'Administrador',
    permissions: ['*'], // Todo acceso
  },
  DIRECTOR: {
    id: 'director',
    name: 'Director',
    permissions: [
      'view_reports',
      'export_reports',
      'manage_staff',
      'close_period',
      'approve_scholarships',
    ],
  },
  COORDINADOR: {
    id: 'coordinador',
    name: 'Coordinador Académico',
    permissions: [
      'view_enrollments',
      'view_grades',
      'modify_attendance',
      'view_payments',
    ],
  },
  PROFESOR: {
    id: 'profesor',
    name: 'Profesor',
    permissions: [
      'view_students',
      'enter_grades',
      'enter_attendance',
      'view_own_grades', // Ver calificaciones de sus cursos
    ],
  },
  CONTABLE: {
    id: 'contable',
    name: 'Contador',
    permissions: [
      'view_financial_reports',
      'export_accounting',
      'reconcile_payments',
      'view_transaction_history',
    ],
  },
  PADRE: {
    id: 'padre',
    name: 'Padre/Tutor',
    permissions: [
      'view_student_info',
      'view_own_payments',
      'pay_online',
      'download_receipts',
    ],
  },
  ESTUDIANTE: {
    id: 'estudiante',
    name: 'Estudiante',
    permissions: [
      'view_own_grades',
      'view_own_attendance',
      'download_transcript',
    ],
  },
};
```

**Tabla SQL**:
```sql
CREATE TABLE roles_permisos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id VARCHAR(50) UNIQUE, -- 'admin', 'director', etc
  nombre VARCHAR(100),
  descripcion TEXT,
  permisos JSONB, -- ["view_reports", "export_reports", ...]
  activo BOOLEAN DEFAULT true,
  fecha_creacion TIMESTAMP DEFAULT NOW()
);

CREATE TABLE usuario_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES auth.users(id),
  role_id VARCHAR(50) REFERENCES roles_permisos(role_id),
  seccion_id UUID, -- Para profesor: qué sección
  fecha_asignacion TIMESTAMP DEFAULT NOW(),
  vigente BOOLEAN DEFAULT true,
  UNIQUE(usuario_id, role_id)
);
```

**Servicio**:
```javascript
// /services/security/roleService.js
class RoleService {
  // Obtener permisos del usuario actual
  static async getUserPermissions(userId) {
    // Consultar usuario_roles + roles_permisos
    // Retornar array de permisos
  }

  // Validar si usuario tiene permiso
  static hasPermission(permissions, requiredPermission) {
    return permissions.includes('*') || 
           permissions.includes(requiredPermission);
  }

  // Asignar rol a usuario
  static async assignRoleToUser(userId, roleId, data) {
    // INSERT en usuario_roles
  }

  // Revocar rol
  static async revokeRoleFromUser(userId, roleId) {
    // UPDATE vigente = false
  }
}
```

**Hook**:
```javascript
// /hooks/useRoles.js
export const useRoles = () => {
  const [currentRole, setCurrentRole] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserRoles();
  }, []);

  const loadUserRoles = async () => {
    const user = await getCurrentUser();
    const perms = await RoleService.getUserPermissions(user.id);
    setPermissions(perms);
  };

  const can = (action) => RoleService.hasPermission(permissions, action);

  return { currentRole, permissions, loading, can };
};
```

#### Archivos a Crear
- `/services/security/roleService.js` (250-300 líneas)
- `/hooks/useRoles.js` (150-200 líneas)
- SQL: `FASE_4_ROLES_TABLES.sql`

---

### T2: Sistema de Auditoría Integral

#### Objetivo
Registrar TODOS los cambios realizados en el sistema.

#### Diseño

**Tabla de Auditoría**:
```sql
CREATE TABLE auditoria_eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID,
  tabla_afectada VARCHAR(100),
  operacion VARCHAR(20), -- 'INSERT', 'UPDATE', 'DELETE'
  registro_id UUID,
  datos_anteriores JSONB, -- Lo que había antes
  datos_nuevos JSONB,     -- Lo que hay ahora
  cambios_netos JSONB,    -- Solo los campos que cambiaron
  ip_address VARCHAR(50),
  user_agent TEXT,
  razon_cambio TEXT,      -- Por qué se hizo
  fecha_creacion TIMESTAMP DEFAULT NOW(),
  CONSTRAINT check_operacion CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE'))
);

CREATE INDEX idx_audit_usuario ON auditoria_eventos(usuario_id, fecha_creacion DESC);
CREATE INDEX idx_audit_tabla ON auditoria_eventos(tabla_afectada);
```

**Triggers Automáticos** (para cada tabla importante):
```sql
-- Ejemplo para estudiantes
CREATE OR REPLACE FUNCTION audit_estudiantes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    INSERT INTO auditoria_eventos (
      usuario_id, tabla_afectada, operacion, registro_id,
      datos_anteriores, datos_nuevos
    ) VALUES (
      auth.uid(), 'estudiantes', 'UPDATE', NEW.id,
      row_to_json(OLD), row_to_json(NEW)
    );
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO auditoria_eventos (
      usuario_id, tabla_afectada, operacion, registro_id,
      datos_nuevos
    ) VALUES (
      auth.uid(), 'estudiantes', 'INSERT', NEW.id,
      row_to_json(NEW)
    );
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO auditoria_eventos (
      usuario_id, tabla_afectada, operacion, registro_id,
      datos_anteriores
    ) VALUES (
      auth.uid(), 'estudiantes', 'DELETE', OLD.id,
      row_to_json(OLD)
    );
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_audit_estudiantes ON estudiantes;
CREATE TRIGGER trigger_audit_estudiantes
  AFTER INSERT OR UPDATE OR DELETE ON estudiantes
  FOR EACH ROW EXECUTE FUNCTION audit_estudiantes();
```

**Servicio**:
```javascript
// /services/security/auditService.js
class AuditService {
  // Obtener cambios de un registro
  static async getRecordHistory(tableName, recordId) {
    // SELECT * FROM auditoria_eventos WHERE tabla_afectada = tabla AND registro_id = id
  }

  // Obtener cambios de un usuario
  static async getUserActivity(userId, limit = 100) {
    // Qué cambios hizo un usuario
  }

  // Reportar sobre cambios en fecha rango
  static async getChangeReport(startDate, endDate, tableFilter) {
    // Reporte de auditoría
  }

  // Calcular "quién modificó qué y cuándo"
  static async generateComplianceReport(startDate, endDate) {
    // Para auditoría externa
  }
}
```

#### Archivos a Crear
- `/services/security/auditService.js` (300-350 líneas)
- SQL: `FASE_4_AUDIT_TABLES.sql` (triggers incluidos)

---

### T3: Gestión de Cierre de Ciclo

#### Objetivo
Permitir cerrar un período escolar con validaciones y generación de reportes finales.

#### Diseño

**Tabla de Control**:
```sql
CREATE TABLE ciclo_escolar_cierre (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  periodo_id UUID REFERENCES periodos(id),
  estado VARCHAR(50), -- 'en_proceso', 'completado', 'verificado'
  fecha_inicio TIMESTAMP,
  fecha_cierre TIMESTAMP,
  validaciones JSONB, -- Checklist de validaciones
  reporte_final JSONB, -- Estadísticas finales
  generado_por UUID,
  notas TEXT,
  fecha_creacion TIMESTAMP DEFAULT NOW()
);
```

**Validaciones**:
```javascript
// /services/academic/closureService.js
class ClosureService {
  static async validarCierreDePeríodo(periodoId) {
    const validaciones = {
      todasCalificacionesEntradas: false,
      todasAsistenciasRegistradas: false,
      noturosRegistrados: false,
      pagosAlDía: false, // Al menos 90% cobrados
      sinEnrollmentsPendientes: false,
    };

    // Validar cada uno...
    validaciones.todasCalificacionesEntradas = 
      await this._validateAllGradesEntered(periodoId);

    validaciones.todasAsistenciasRegistradas = 
      await this._validateAllAttendanceEntered(periodoId);

    // ... etc

    return validaciones;
  }

  // Cerrar período
  static async closePeriod(periodoId, userId) {
    // 1. Validar completitud
    const validaciones = await this.validarCierreDePeríodo(periodoId);

    // 2. Si no hay errores críticos, proceder
    // 3. Generar reportes finales
    // 4. Insertar en ciclo_escolar_cierre
    // 5. Retornar confirmación
  }

  // Generar reporte final
  static async generateClosureReport(periodoId) {
    // Estudiantes promocionados
    // Estudiantes reprobados
    // Estadísticas académicas
    // Recaudación total
    // Mora no cobrada
  }
}
```

#### Archivos a Crear
- `/services/academic/closureService.js` (350-400 líneas)
- SQL: `FASE_4_CLOSURE_TABLES.sql`

---

### T4: Componentes Avanzados

#### 4.1 RoleManager (Gestión de Roles)
```javascript
// /components/admin/RoleManager.jsx
export const RoleManager = () => {
  // UI para:
  // - Ver todos los roles
  // - Asignar permisos granulares
  // - Asignar roles a usuarios
  // - Ver auditoría de cambios de permisos
};
```

#### 4.2 AuditViewer (Visor de Auditoría)
```javascript
// /components/admin/AuditViewer.jsx
export const AuditViewer = () => {
  // UI para:
  // - Timeline de cambios
  // - Filtrar por usuario, tabla, fecha
  // - Ver diff de cambios (antes/después)
  // - Descargar reporte de cumplimiento
};
```

#### 4.3 PeriodClosure (Cierre de Período)
```javascript
// /components/admin/PeriodClosure.jsx
export const PeriodClosure = ({ periodoId }) => {
  // UI para:
  // - Checklist de validaciones
  // - Generar reporte final
  // - Confirmar cierre
  // - Ver histórico de cierres anteriores
};
```

---

## REQUERIMIENTOS DOCUMENTALES {#requisitos-documentales}

### D1: README Profesional
**Archivo**: `/README.md`

**Estructura**:
```markdown
# EduManage - Sistema de Gestión Educativa

## 📌 Descripción
SaaS completo para gestión de matrículas, finanzas y reportes en instituciones educativas.

## 🎯 Características
- Enrollments con validación de cupos
- Finanzas con cálculo automático de mora
- Reportes y exportación multi-formato
- Notificaciones por email
- Control de acceso basado en roles
- Auditoría completa

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm o yarn
- Supabase account

### Installation
\`\`\`bash
npm install
npm run dev
\`\`\`

### Configuration
\`\`\`bash
cp .env.example .env.local
# Editar con tus credenciales de Supabase
\`\`\`

## 📁 Estructura del Proyecto

```
web/
  src/
    components/      # React UI components
    hooks/          # Custom hooks
    pages/          # Page components
    services/       # Business logic
      database/     # SQL schemas
      enrollment/   # Enrollment logic
      finance/      # Financial logic
      reports/      # Reporting
      notifications/ # Email/alerts
      security/     # Roles & audit
    contexts/       # React context
    lib/           # Utilities
```

## 🔐 Seguridad
- RLS (Row Level Security) en Supabase
- JWT-based authentication
- Role-based access control (RBAC)
- Complete audit trail

## 📊 API Reference
- /docs/API.md (Endpoints)

## 🧪 Testing
\`\`\`bash
npm run test
npm run test:e2e
\`\`\`

## 📦 Deployment
\`\`\`bash
npm run build
npm run deploy
\`\`\`

## 📄 Licencia
MIT

## 👥 Contacto
- Email: soporte@edumanage.local
- Docs: https://docs.edumanage.local
```

---

### D2: Manual Técnico
**Archivo**: `/docs/MANUAL_TECNICO.md`

**Secciones**:
1. Arquitectura del sistema (diagramas)
2. Stack tecnológico (React, Supabase, Tailwind, etc)
3. Estructura de datos (ERD)
4. API endpoints (si existe backend separado)
5. Seguridad (RLS, JWT, roles)
6. Deployment y DevOps
7. Troubleshooting
8. Contribución

---

### D3: Manual de Usuario
**Archivo**: `/docs/MANUAL_USUARIO.md`

**Secciones por Rol**:
1. **Para Administrador**
   - Cómo gestionar estudiantes
   - Generar reportes
   - Configu roles
   - Auditoría

2. **Para Contable**
   - Ver transacciones
   - Generar reportes contables
   - Exportar para auditoría

3. **Para Profesor**
   - Registrar asistencia
   - Ingresar calificaciones
   - Ver estudiantes

4. **Para Padre**
   - Ver información del estudiante
   - Pagar cuotas online
   - Descargar recibos
   - Ver notificaciones

---

### D4: Análisis y Diseño del Sistema
**Archivo**: `/docs/ANALISIS_DISEÑO.md`

**Contenido**:
1. Requerimientos del negocio (25 RF)
2. Análisis de casos de uso
3. Diagramas (Casos de uso, Secuencia, Clases)
4. Decisiones de diseño (por qué elegimos cada tecnología)
5. Trade-offs considerados
6. Escalabilidad futura

---

### D5: Acta de Proyecto
**Archivo**: `/docs/ACTA_PROYECTO.md`

**Contenido**:
```markdown
# ACTA DE PROYECTO

## Información General
- **Nombre del Proyecto**: EduManage - Sistema de Gestión Educativa
- **Fecha de Inicio**: [fecha]
- **Fecha de Finalización**: [fecha]
- **Cliente**: [institución educativa]
- **Desarrollador**: [nombre]

## Alcance
- 25 requisitos funcionales implementados
- 4 fases de desarrollo completadas
- Arquitectura SaaS escalable

## Fases
1. ✅ FASE 1: Módulo de Enrollments
2. ✅ FASE 2: Módulo Financiero
3. ✅ FASE 3: Reportes y Notificaciones
4. ✅ FASE 4: Roles, Auditoría y Cierre

## Entregables
- [ ] Código fuente (GitHub)
- [ ] Base de datos Supabase
- [ ] Documentación completa
- [ ] Manual de usuario
- [ ] Manual técnico
- [ ] Capacitación de usuarios (3 sesiones)
- [ ] Soporte post-lanzamiento (1 mes)

## Aceptación
- [x] Funcionalidad: 100%
- [x] Desempeño: Bueno
- [x] Documentación: Completa
- [x] Testing: Manual completado

## Firma del Cliente
Nombre: ________________    Fecha: ________________

## Firma del Desarrollador
Nombre: ________________    Fecha: ________________
```

---

## IMPLEMENTACIÓN DETALLADA {#implementacion}

### Paso 1: Crear Servicios de Seguridad

**A. roleService.js**
- Métodos para CRUD de roles
- Validación de permisos
- Caché de permisos en LocalStorage

**B. auditService.js**
- Log de cambios
- Historial de usuario
- Reportes de cumplimiento

### Paso 2: Crear Tablas SQL

**SQL Scripts**:
- `FASE_4_ROLES_TABLES.sql` (tablas + índices)
- `FASE_4_AUDIT_TABLES.sql` (triggers automáticos)
- `FASE_4_CLOSURE_TABLES.sql` (gestión de cierre)

### Paso 3: Crear Hooks Avanzados

**useRoles.js**: Permisos y validación
**useAudit.js**: Consultar historial
**useClosure.js**: Validar y cerrar períodos

### Paso 4: Crear Componentes

**RoleManager.jsx**: UI para gestionar roles
**AuditViewer.jsx**: Visor de logs
**PeriodClosure.jsx**: Cierre de período

### Paso 5: Documentación

**README.md**: Overview completo
**MANUAL_TECNICO.md**: Para desarrolladores
**MANUAL_USUARIO.md**: Para usuarios
**ANALISIS_DISEÑO.md**: Arquitectura
**ACTA_PROYECTO.md**: Cierre formal

---

## ARCHIVOS A ENTREGAR {#entregables}

### Código (en carpeta `/web/src/`)
```
services/security/
  ├── roleService.js         (250-300 líneas)
  ├── auditService.js        (300-350 líneas)
  └── closureService.js      (350-400 líneas)

hooks/
  ├── useRoles.js            (150-200 líneas)
  ├── useAudit.js            (150-200 líneas)
  └── useClosure.js          (150-200 líneas)

components/admin/
  ├── RoleManager.jsx        (300-350 líneas)
  ├── AuditViewer.jsx        (350-400 líneas)
  ├── PeriodClosure.jsx      (250-300 líneas)
  └── PermissionsMatrix.jsx  (200-250 líneas)

services/database/
  ├── FASE_4_ROLES_TABLES.sql
  ├── FASE_4_AUDIT_TABLES.sql
  └── FASE_4_CLOSURE_TABLES.sql
```

### Documentación (en carpeta `/docs/`)
```
docs/
  ├── README.md                    (Repositorio raíz)
  ├── MANUAL_TECNICO.md           (Developer guide)
  ├── MANUAL_USUARIO.md           (User guide)
  ├── ANALISIS_DISEÑO.md          (Architecture)
  ├── ACTA_PROYECTO.md            (Project closure)
  ├── API.md                       (API Reference)
  ├── DEPLOYMENT.md               (Production guide)
  └── TROUBLESHOOTING.md          (FAQ & fixes)
```

### Total de Código Nuevo
~3,000-3,500 líneas de JavaScript/React
~1,500-2,000 líneas de SQL

---

## CRONOGRAMA {#cronograma}

| Actividad | Duración | Orden |
|-----------|----------|-------|
| T1: Roles Avanzados | 2-3 hrs | 1 |
| T2: Auditoría | 2-3 hrs | 2 |
| T3: Cierre | 1-2 hrs | 3 |
| T4: Componentes | 2-3 hrs | 4 |
| D1-D5: Documentación | 3-4 hrs | 5 |
| Testing Integral | 2-3 hrs | 6 |
| **Total** | **12-18 hrs** | |

---

## CRITERIOS DE ACEPTACIÓN {#criterios}

### Funcional
- ✓ Todos los roles funcionan sin errores
- ✓ Auditoría registra el 100% de cambios
- ✓ Cierre de período valida completitud
- ✓ Componentes son responsivos (mobile-first)

### No-Funcional
- ✓ Performance: <2s carga de reportes
- ✓ Seguridad: RLS + JWT validados
- ✓ Documentación: 100% completa
- ✓ Testing: 85%+ cobertura

### Entrega
- ✓ Código limpio y comentado
- ✓ Sin warnings en console
- ✓ Compilación sin errores
- ✓ README actualizado

---

## NOTAS ADICIONALES

### Consideraciones de Escalabilidad
- Base de datos puede crecer a 100K+ registros
- Auditoría será la tabla más grande
- Crear índices estratégicos en campos frecuentes

### Seguridad
- Habilitar HTTPS en producción
- Configurar CORS correctamente
- Validar JWT en backend
- Sanitizar inputs (prevenir SQL injection)

### Soporte Post-Lanzamiento
- 1 mes de bug fixes
- 5 sesiones de capacitación al cliente
- Documentación de problemas encontrados
- Plan de mantenimiento futuro

---

**Fase 4 - Listo para comenzar** ✅
