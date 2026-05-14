# FASE 2: Módulo Financiero - Documentación Técnica

## 📋 Visión General

La **FASE 2** implementa toda la lógica de pagos, cálculo de mora, gestión de planes y control de acceso basado en roles.

### Requisitos Funcionales Cubiertos
- **RF 10**: Pagos de inscripción en línea
- **RF 11**: Pagos de mensualidad
- **RF 12**: Recibos automáticos
- **RF 13**: Mora por atraso (cálculo automático)
- **RF 14**: Planes de pago
- **RF 15**: Becas/descuentos
- **RF 21**: Control por roles (RLS en Supabase)

---

## 🏗️ Arquitectura

```
src/services/finance/
├── moraService.js          # Cálculos puros (sin efectos secundarios)
└── paymentService.js       # Integración con Supabase

src/hooks/
└── useFinances.js          # Hook React para gestionar estado de pagos

src/components/
└── PaymentForm.jsx         # UI de ejemplo

src/services/database/
└── RLS_SECURITY_POLICIES.sql  # Políticas de seguridad
```

---

## 📝 Servicios Creados

### 1. **moraService.js** - Cálculo de Mora (Función Pura)

**Principios**:
- Sin efectos secundarios
- Totalmente testeable
- Cálculos precisos con 2 decimales

**Funciones principales**:

#### `calculateFinalPaymentAmount(paymentData)`
La función **PRINCIPAL**. Calcula el monto total considerando mora, descuentos y beca.

```javascript
// Entrada
const paymentData = {
  baseAmount: 1000,           // Monto original
  dueDate: "2024-12-15",      // Fecha de vencimiento
  dailyMoraPercentage: 0.5,   // 0.5% diario
  scholarshipPercentage: 25,  // 25% de beca
  paymentDate: new Date()     // Hoy (por defecto)
};

// Salida
{
  baseAmount: 1000,
  moraAmount: 50,             // Si hay atraso
  discountAmount: 262.5,      // Beca aplicada
  subtotalAmount: 1050,       // Base + mora
  finalAmount: 787.5,         // Final a pagar
  isOverdue: true,
  daysOverdue: 10,
  overdueDetails: {...},
  moraDetails: {...},
  discountDetails: {...},
  summary: {
    description: "Mora: 10 días de atraso @ 0.5% diario | Beca/Descuento: 25%",
    items: [...]
  }
}
```

**Orden de cálculos**:
1. ✓ Verificar si hay atraso
2. ✓ Calcular mora (si procede)
3. ✓ Aplicar descuentos/beca
4. ✓ Retornar desglose completo

#### Otras funciones:
- `calculateOverdueStatus()` - Verifica días de atraso
- `calculateMoraCharge()` - Calcula cargo por mora con límite máximo
- `calculateScholarshipDiscount()` - Aplica descuentos
- `validatePaymentAmount()` - Valida si pago es suficiente

---

### 2. **paymentService.js** - Servicios de Transacciones

**Integración con Supabase**. Maneja inserciones, lecturas y actualizaciones.

#### `getStudentAccountStatus(studentId)`
Obtiene el estado completo de cuenta del estudiante.

```javascript
const status = await getStudentAccountStatus('student-uuid');

// Retorna:
{
  student: {...},              // Datos del estudiante
  plan: {...},                 // Plan de pago asignado
  scholarship: 25,             // % de beca
  transactions: [...],         // Historial de pagos
  pendingPayments: [...],      // Cuotas pendientes
  summary: {
    totalPaid: 5000,
    totalPending: 1500,
    lastPaymentDate: "2024-12-10",
    status: "ADEUDADO"          // "AL_DÍA" o "ADEUDADO"
  }
}
```

#### `processPayment(paymentData)`
**Flujo atómico de pago**:

```javascript
const result = await processPayment({
  studentId: 'uuid',
  concept: 'mensualidad',      // o 'inscripcion'
  baseAmount: 1000,
  dueDate: '2024-12-15',
  paymentAmount: 787.50,       // Monto a pagar
  stripeId: null               // ID de Stripe (si aplica)
});

// Retorna transacción con datos para recibo
{
  success: true,
  transactionId: 'uuid',
  receiptData: {
    transactionNumber: 'TXN-ABC123',
    studentName: 'Juan García',
    calculation: {...}          // Desglose de mora y descuentos
  }
}
```

#### `generateReceiptData(receiptData)`
Prepara JSON estructurado para renderizar recibo o generar PDF.

```javascript
{
  header: {
    title: 'RECIBO DE PAGO',
    receiptNumber: 'TXN-ABC123',
    issueDate: '2024-12-15'
  },
  payment: {
    concept: 'Cuota de Mensualidad',
    dueDate: '2024-12-15',
    paymentDate: '2024-12-20',
    daysOverdue: 5
  },
  breakdown: {
    items: [
      { concept: 'Monto Base', amount: 1000 },
      { concept: 'Cargo por Mora', amount: 50 },
      { concept: 'Descuento/Beca', amount: -262.5 }
    ],
    finalAmount: 787.50
  },
  notes: {
    summary: "Mora: 5 días de atraso @ 0.5% diario | Beca/Descuento: 25%",
    overdue: "Pagado con 5 días de atraso"
  }
}
```

---

### 3. **useFinances Hook** - Gestión de Estado

**Responsabilidad**: Orquestar servicios y manejar estado React.

#### Estados principales:
```javascript
const {
  // Estado
  accountStatus,         // Estado de cuenta completo
  transactions,          // Historial de transacciones
  currentReceipt,        // Recibo actual
  paymentCalculation,    // Cálculo en tiempo real
  amountDue,             // Monto adeudado
  loading,               // Cargando datos
  paymentProcessing,     // Procesando pago
  error,                 // Error actual

  // Métodos
  fetchAccountStatus,
  calculatePaymentAmount,
  processPaymentSimulated,    // Para pruebas
  processPaymentWithStripe,   // Integración real
  generateReceiptData,
  checkOverdueStatus,
  getPendingPaymentsSummary
} = useFinances();
```

#### Flujo de uso típico:
```javascript
// 1. Cargar estado al montar
useEffect(() => {
  fetchAccountStatus(studentId);
}, [studentId]);

// 2. Calcular monto con mora y descuentos
await calculatePaymentAmount(studentId, 'mensualidad', 1000, '2024-12-15');

// 3. Procesar pago
const result = await processPaymentSimulated({
  studentId,
  concept: 'mensualidad',
  baseAmount: 1000,
  dueDate: '2024-12-15',
  paymentAmount: amountDue
});

// 4. Mostrar recibo
const receipt = generateReceiptData(result.receiptData);
```

---

## 🔐 Seguridad - RLS (Row Level Security)

**Archivo**: `RLS_SECURITY_POLICIES.sql`

**3 Niveles de Acceso**:

### 1. **ADMIN** - Acceso Total
```sql
CREATE POLICY "admin_transacciones_all"
ON transacciones FOR ALL
USING (auth.jwt() ->> 'role' = 'admin');
```
✓ Ver todas las transacciones
✓ Crear, actualizar, eliminar
✓ Acceso a reportes completos

### 2. **STAFF** - Lectura y Moderación
```sql
CREATE POLICY "staff_transacciones_select" ON transacciones FOR SELECT
USING (auth.jwt() ->> 'role' = 'staff');

CREATE POLICY "staff_transacciones_update" ON transacciones FOR UPDATE
USING (auth.jwt() ->> 'role' = 'staff');
```
✓ Ver todas las transacciones
✓ Actualizar estados
✗ No puede eliminar

### 3. **PADRE** - Vista Restringida (Subquery)
```sql
CREATE POLICY "padre_transacciones_ver_propios_hijos"
ON transacciones FOR SELECT
USING (
  estudiante_id IN (
    SELECT estudiante_id 
    FROM padres_estudiantes 
    WHERE padre_email = auth.email()
  )
);
```
✓ Ver solo transacciones de sus hijos
✗ No puede ver otros estudiantes

**Tabla necesaria**: `padres_estudiantes`
```sql
CREATE TABLE padres_estudiantes (
  id UUID PRIMARY KEY,
  padre_email VARCHAR(255),  -- Email del padre en auth
  estudiante_id UUID REFERENCES estudiantes(id),
  relacion VARCHAR(50)       -- 'padre', 'madre', 'tutor'
);
```

### Configurar Claims en JWT

En **Supabase Dashboard > Authentication > Policies**, agregar custom claim:
```json
{
  "role": "admin"  // o "staff" o "padre"
}
```

O usar Auth Trigger para asignar automáticamente.

---

## 📊 Esquema de Base de Datos Requerido

### Tablas Principales

```sql
-- Planes de pago (configuración)
CREATE TABLE planes_pago (
  id UUID PRIMARY KEY,
  nombre VARCHAR(100),           -- "Plan Mensual", "Plan Semestral"
  monto_base DECIMAL(10,2),     -- $1000
  dia_vencimiento INT,          -- Día del mes (15)
  porcentaje_mora DECIMAL(5,2)  -- 0.5% diario
);

-- Asignación de estudiante a plan
CREATE TABLE estudiantes_planes (
  id UUID PRIMARY KEY,
  estudiante_id UUID REFERENCES estudiantes(id),
  plan_id UUID REFERENCES planes_pago(id),
  beca_descuento_porcentaje INT -- 0-100%
);

-- Transacciones (pagos realizados)
CREATE TABLE transacciones (
  id UUID PRIMARY KEY,
  estudiante_id UUID REFERENCES estudiantes(id),
  monto_pagado DECIMAL(10,2),
  concepto VARCHAR(50),         -- 'inscripcion', 'mensualidad'
  estado VARCHAR(50),           -- 'completado', 'pendiente', 'rechazado'
  fecha_pago TIMESTAMP,
  stripe_id VARCHAR(200),
  mora_aplicada DECIMAL(10,2),
  descuento_aplicado DECIMAL(10,2),
  detalles_calculo JSONB,       -- Auditoría completa
  created_at TIMESTAMP DEFAULT NOW()
);

-- Cuotas pendientes por pagar
CREATE TABLE cuotas_pendientes (
  id UUID PRIMARY KEY,
  estudiante_id UUID REFERENCES estudiantes(id),
  concepto VARCHAR(50),
  monto_adeudado DECIMAL(10,2),
  fecha_vencimiento DATE,
  estado VARCHAR(50),           -- 'pendiente', 'pagada', 'vencida'
  fecha_pago TIMESTAMP
);
```

---

## 🧪 Testing & Ejemplos

### Test 1: Calcular mora correctamente
```javascript
const result = moraService.calculateFinalPaymentAmount({
  baseAmount: 1000,
  dueDate: '2024-12-01',
  dailyMoraPercentage: 0.5,     // 0.5% diario
  scholarshipPercentage: 25,    // 25% beca
  paymentDate: '2024-12-11'     // 10 días de atraso
});

// Esperado:
// Base: $1000
// Mora (10 días * 0.5%): +$50
// Subtotal: $1050
// Descuento (25%): -$262.50
// Total: $787.50

console.assert(result.finalAmount === 787.50);
console.assert(result.moraAmount === 50);
console.assert(result.daysOverdue === 10);
```

### Test 2: RLS - Padre solo ve sus hijos
```sql
-- Conectar como padre@example.com
SET jwt TO (SELECT encode(
  jsonb_build_object('role', 'padre', 'email', 'padre@example.com')::text::bytea, 
  'base64'
));

-- Debe retornar SOLO transacciones del hijo
SELECT * FROM transacciones 
WHERE estudiante_id = 'uuid-del-hijo';  -- ✓ Visible

-- Debe retornar 0 filas
SELECT * FROM transacciones 
WHERE estudiante_id = 'uuid-otro-estudiante';  -- ✗ Bloqueado por RLS
```

---

## 📦 Instalación y Setup

### 1. Crear tablas en Supabase
```sql
-- Copiar y ejecutar el script de tablas
-- (Ver archivo SQL completo)
```

### 2. Habilitar RLS
```sql
-- Copiar y ejecutar RLS_SECURITY_POLICIES.sql
-- En Supabase > SQL Editor
```

### 3. Variables de entorno (.env)
```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxxxx
```

### 4. Usar en componente
```javascript
import useFinances from '@/hooks/useFinances';

export const MiComponente = ({ studentId }) => {
  const { accountStatus, processPaymentSimulated } = useFinances();
  
  // ...
};
```

---

## 🚀 Próximos Pasos: FASE 3

La **FASE 3** requerirá:

1. **Módulo de Reportes** (RF 16, 17, 19, 20)
   - Reporte de pagos por curso
   - Reporte de morosidad
   - Exportación de matrícula (CSV/Excel)
   - Exportación contable (JSON/PDF)

2. **Sistema de Notificaciones** (RF 18)
   - Correos de vencimiento
   - Alertas de mora
   - Notificaciones de pago confirmado

3. **Integración con Asistencia/Calificaciones** (RF 24)
   - API para vincular datos
   - Validaciones cruzadas

**Información necesaria para la FASE 3**:
- ¿Qué datos deben incluirse en reportes?
- ¿Qué servicios de email usar? (Sendgrid, Resend, etc)
- ¿Qué formato para exportaciones? (CSV, Excel, PDF)
- ¿Existe API de asistencia/calificaciones?

---

## 📞 Soporte

Para reportar errores o sugerencias, contacta al equipo de desarrollo.

**Última actualización**: Fase 2 Completada
**Estado**: ✓ Listo para Fase 3
