# 🗄️ Vitaly Database - PostgreSQL Schema

Esquema de base de datos completo para Vitaly, optimizado para PostgreSQL 14+ y Supabase.

## 📋 Tabla de Contenidos

- [Descripción General](#descripción-general)
- [Requisitos](#requisitos)
- [Instalación](#instalación)
- [Estructura de Tablas](#estructura-de-tablas)
- [Triggers Automáticos](#triggers-automáticos)
- [Row Level Security (RLS)](#row-level-security-rls)
- [Datos de Prueba](#datos-de-prueba)
- [Mantenimiento](#mantenimiento)

---

## 📖 Descripción General

Este directorio contiene todos los scripts SQL necesarios para configurar la base de datos de Vitaly:

- **schema.sql**: Definición de tablas, índices y constraints
- **triggers.sql**: Triggers automáticos para lógica de negocio
- **rls.sql**: Políticas de Row Level Security
- **seed.sql**: Datos iniciales para desarrollo/testing

### Versión

- **Version**: 2.0
- **PostgreSQL**: 14+
- **Supabase**: Compatible
- **PostGIS**: Requerido para geolocalización
- **Last Updated**: 2024-02-12

---

## ✅ Requisitos

- PostgreSQL 14 o superior
- Extensiones requeridas:
  - `uuid-ossp` o `pgcrypto` (para UUIDs)
  - `postgis` (para geolocalización)
- Supabase (recomendado) o PostgreSQL standalone

---

## 🚀 Instalación

### Opción 1: Supabase (Recomendado)

1. Crea un proyecto en [Supabase](https://supabase.com)

2. Abre el SQL Editor en Supabase Dashboard

3. Ejecuta los scripts en este orden:

```sql
-- 1. Schema (tablas e índices)
\i database/schema.sql

-- 2. Triggers (lógica automática)
\i database/triggers.sql

-- 3. RLS (seguridad)
\i database/rls.sql

-- 4. Seed (datos de prueba - opcional)
\i database/seed.sql
```

### Opción 2: PostgreSQL Local

```bash
# Conectar a PostgreSQL
psql -U postgres -d vitaly

# Ejecutar scripts
\i database/schema.sql
\i database/triggers.sql
\i database/rls.sql
\i database/seed.sql
```

### Opción 3: Script Automatizado

```bash
# Crear script de instalación
cat database/schema.sql database/triggers.sql database/rls.sql > database/install.sql

# Ejecutar
psql -U postgres -d vitaly -f database/install.sql
```

---

## 📊 Estructura de Tablas

### Tablas Principales

| Tabla | Descripción | Registros Típicos |
|-------|-------------|-------------------|
| `users` | Usuarios del sistema | 1 por usuario |
| `user_profiles` | Perfiles extendidos | 1 por usuario |
| `appointments` | Citas médicas | 5-20 por usuario |
| `medications` | Medicamentos activos | 2-10 por usuario |
| `medication_logs` | Registro de tomas | 30-90 por medicamento |
| `wellness_data` | Datos diarios de bienestar | 365 por usuario/año |
| `medical_history` | Historial médico | 10-50 por usuario |
| `conversations` | Chat con IA | 5-20 por usuario |
| `reminders` | Recordatorios | 3-10 por usuario |
| `notifications` | Notificaciones | 50-200 por usuario |
| `health_metrics` | Métricas adicionales | Variable |
| `medical_centers` | Centros médicos | 100-1000 (compartido) |

### Diagrama de Relaciones

```
users (1) ──┬── (1) user_profiles
            ├── (*) appointments
            ├── (*) medications ── (*) medication_logs
            ├── (*) wellness_data
            ├── (*) medical_history
            ├── (*) conversations
            ├── (*) reminders
            ├── (*) notifications
            └── (*) health_metrics

medical_centers (independiente, lectura pública)
```

### Campos Importantes

#### users
- `id` (UUID, PK): Identificador único
- `clerk_id` (TEXT, UNIQUE): ID de Clerk (opcional)
- `email` (TEXT, UNIQUE): Email del usuario
- `blood_type`: Tipo de sangre (A+, A-, B+, B-, AB+, AB-, O+, O-)
- `is_active`: Usuario activo/inactivo

#### appointments
- `appointment_at` (TIMESTAMPTZ): Fecha y hora de la cita
- `status`: scheduled | completed | cancelled | rescheduled
- `location` (GEOGRAPHY): Coordenadas GPS del lugar

#### medications
- `schedule` (TEXT[]): Horarios de toma ['08:00', '20:00']
- `stock` (INTEGER): Unidades disponibles
- `stock_alert_threshold`: Umbral para alerta (default: 5)

#### wellness_data
- `score` (INTEGER 0-100): Calculado automáticamente
- `date` (DATE): Único por usuario/día

---

## ⚙️ Triggers Automáticos

### 1. update_updated_at_column
**Tablas**: Todas con campo `updated_at`  
**Acción**: Actualiza `updated_at = NOW()` en cada UPDATE

### 2. create_user_profile
**Tabla**: users  
**Acción**: Crea automáticamente un registro en `user_profiles` al insertar usuario

### 3. update_medication_stock
**Tabla**: medication_logs  
**Acción**: Reduce stock de medicamento cuando se registra una toma (si no fue saltada)

### 4. validate_appointment_date
**Tabla**: appointments  
**Acción**: Valida que no se creen citas en fechas pasadas

### 5. schedule_appointment_reminder
**Tabla**: appointments  
**Acción**: Crea notificación automática 24h antes de la cita

### 6. mark_reminder_sent
**Tabla**: notifications  
**Acción**: Marca `reminder_sent = TRUE` en appointment cuando se envía notificación

### 7. calculate_wellness_score
**Tabla**: wellness_data  
**Acción**: Calcula score de bienestar (0-100) basado en:
- Sueño (0-25 pts): Óptimo 7-9 horas
- Hidratación (0-25 pts): Óptimo 2-3 litros
- Ejercicio (0-25 pts): Óptimo 30+ minutos
- Ánimo (0-25 pts): Rating 1-5

### 8. check_medication_low_stock
**Tabla**: medications  
**Acción**: Crea notificación cuando stock <= threshold

---

## 🔐 Row Level Security (RLS)

### Políticas Implementadas

Todas las tablas tienen RLS habilitado con políticas que aseguran:

1. **Usuarios solo ven sus propios datos**
   ```sql
   USING (user_id = auth.uid())
   ```

2. **Usuarios solo pueden modificar sus propios datos**
   ```sql
   WITH CHECK (user_id = auth.uid())
   ```

3. **medical_centers es de lectura pública**
   ```sql
   USING (true)  -- Cualquier usuario autenticado
   ```

4. **notifications permite insert del sistema**
   ```sql
   WITH CHECK (true)  -- Service role bypass RLS
   ```

### Funciones de Seguridad

```sql
-- Verificar ownership
is_owner(resource_user_id UUID) RETURNS BOOLEAN

-- Verificar usuario activo
is_active_user() RETURNS BOOLEAN

-- Verificar RLS habilitado
verify_rls_enabled() RETURNS TABLE
```

### Testing RLS

```sql
-- Verificar que RLS está habilitado
SELECT * FROM verify_rls_enabled();

-- Simular usuario (en Supabase)
SELECT auth.uid();  -- Debe retornar UUID del usuario actual
```

---

## 🌱 Datos de Prueba

El archivo `seed.sql` incluye:

### Medical Centers (5 ejemplos en Lima, Perú)
- Hospital Nacional Edgardo Rebagliati Martins
- Clínica San Felipe
- Farmacia Universal
- Laboratorio Clínico ROE
- Centro de Emergencias 24H

### Usuario de Prueba
- **Email**: test@vitaly.app
- **Nombre**: Juan Pérez
- **Datos**: Incluye citas, medicamentos, wellness data, historial médico

### ⚠️ Importante
Los datos de seed son solo para desarrollo. **NO ejecutar en producción**.

---

## 🔧 Mantenimiento

### Backup

```bash
# Backup completo
pg_dump -h db.your-project.supabase.co -U postgres -d postgres > backup.sql

# Backup solo schema
pg_dump -h db.your-project.supabase.co -U postgres -d postgres --schema-only > schema_backup.sql

# Backup solo datos
pg_dump -h db.your-project.supabase.co -U postgres -d postgres --data-only > data_backup.sql
```

### Restore

```bash
psql -h db.your-project.supabase.co -U postgres -d postgres < backup.sql
```

### Limpieza de Datos Antiguos

```sql
-- Eliminar notificaciones enviadas hace más de 30 días
DELETE FROM notifications
WHERE sent = TRUE
AND sent_at < NOW() - INTERVAL '30 days';

-- Eliminar conversaciones antiguas (opcional)
DELETE FROM conversations
WHERE created_at < NOW() - INTERVAL '1 year';

-- Archivar wellness_data antiguo (opcional)
-- Mover a tabla de archivo en lugar de eliminar
```

### Optimización

```sql
-- Analizar tablas para optimizar queries
ANALYZE users;
ANALYZE appointments;
ANALYZE medications;
ANALYZE wellness_data;

-- Vacuum para recuperar espacio
VACUUM ANALYZE;

-- Reindexar si es necesario
REINDEX TABLE appointments;
```

### Monitoreo

```sql
-- Ver tamaño de tablas
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Ver índices más grandes
SELECT
    schemaname,
    tablename,
    indexname,
    pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC
LIMIT 10;

-- Ver queries lentas (requiere pg_stat_statements)
SELECT
    query,
    calls,
    total_time,
    mean_time,
    max_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

---

## 📝 Notas Adicionales

### Extensiones PostGIS

Para búsquedas geográficas:

```sql
-- Buscar centros médicos cercanos (radio 5km)
SELECT
    name,
    address,
    ST_Distance(
        location,
        ST_SetSRID(ST_MakePoint(-77.0428, -12.0464), 4326)::geography
    ) / 1000 AS distance_km
FROM medical_centers
WHERE ST_DWithin(
    location,
    ST_SetSRID(ST_MakePoint(-77.0428, -12.0464), 4326)::geography,
    5000  -- 5km en metros
)
ORDER BY distance_km;
```

### Migraciones

Para cambios futuros en el schema:

1. Crear archivo `migrations/001_add_feature.sql`
2. Aplicar con control de versiones
3. Documentar cambios en CHANGELOG.md

### Performance Tips

1. **Índices**: Ya están optimizados para queries comunes
2. **Particionamiento**: Considerar para `wellness_data` si crece mucho
3. **Archivado**: Mover datos antiguos a tablas de archivo
4. **Caching**: Usar Redis para datos frecuentes (centros médicos)

---

## 🆘 Troubleshooting

### Error: extension "postgis" does not exist
```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

### Error: permission denied for schema public
```sql
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
```

### Error: RLS policies blocking queries
```sql
-- Verificar que auth.uid() retorna el UUID correcto
SELECT auth.uid();

-- Temporalmente deshabilitar RLS para debugging (solo desarrollo)
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
```

---

## 📞 Soporte

Para problemas o preguntas:
- Email: dev@vitaly.app
- GitHub Issues: [Repositorio](https://github.com/vitaly/backend/issues)
- Documentación: [Wiki](https://github.com/vitaly/backend/wiki)

---

**Última actualización**: 2024-02-12  
**Versión**: 2.0  
**Mantenido por**: Equipo Vitaly
