-- ============================================================================
-- MIGRATION: Agregar soporte para Hábitos y Métricas de Salud
-- Fecha: 2026-02-12
-- Descripción: Agrega tabla habits y actualiza health_metrics con columna date
-- ============================================================================

-- ============================================================================
-- 1. Actualizar tabla health_metrics
-- ============================================================================

-- Agregar columna date si no existe
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'health_metrics' AND column_name = 'date'
    ) THEN
        ALTER TABLE health_metrics 
        ADD COLUMN date DATE NOT NULL DEFAULT CURRENT_DATE;
        
        -- Crear índice para la nueva columna
        CREATE INDEX IF NOT EXISTS idx_health_metrics_date ON health_metrics(date DESC);
        
        RAISE NOTICE 'Columna date agregada a health_metrics';
    ELSE
        RAISE NOTICE 'Columna date ya existe en health_metrics';
    END IF;
END $$;

-- Actualizar CHECK constraint para incluir nuevos tipos de métricas
ALTER TABLE health_metrics DROP CONSTRAINT IF EXISTS health_metrics_metric_type_check;

ALTER TABLE health_metrics 
ADD CONSTRAINT health_metrics_metric_type_check 
CHECK (metric_type IN (
    'sleep', 'exercise', 'water', 'weight', 
    'blood_pressure', 'heart_rate', 'glucose', 
    'temperature', 'oxygen_saturation', 'bmi'
));

-- ============================================================================
-- 2. Crear tabla habits
-- ============================================================================

CREATE TABLE IF NOT EXISTS habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    goal_value DECIMAL(10,2) NOT NULL,
    goal_unit TEXT NOT NULL,
    current_value DECIMAL(10,2) DEFAULT 0,
    color TEXT DEFAULT '#4CAF50',
    icon TEXT,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear índices
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_active ON habits(active) WHERE active = TRUE;

-- Agregar comentario
COMMENT ON TABLE habits IS 'Hábitos y objetivos diarios del usuario';

-- ============================================================================
-- 3. Verificación
-- ============================================================================

DO $$
DECLARE
    metrics_count INTEGER;
    habits_count INTEGER;
    has_date_column BOOLEAN;
BEGIN
    -- Verificar tabla health_metrics
    SELECT COUNT(*) INTO metrics_count 
    FROM information_schema.tables 
    WHERE table_name = 'health_metrics';
    
    -- Verificar columna date
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'health_metrics' AND column_name = 'date'
    ) INTO has_date_column;
    
    -- Verificar tabla habits
    SELECT COUNT(*) INTO habits_count 
    FROM information_schema.tables 
    WHERE table_name = 'habits';
    
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'VERIFICACIÓN DE MIGRACIÓN';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Tabla health_metrics existe: %', (metrics_count > 0);
    RAISE NOTICE 'Columna date existe: %', has_date_column;
    RAISE NOTICE 'Tabla habits existe: %', (habits_count > 0);
    RAISE NOTICE '==============================================';
    
    IF metrics_count > 0 AND has_date_column AND habits_count > 0 THEN
        RAISE NOTICE '✅ Migración completada exitosamente';
    ELSE
        RAISE WARNING '⚠️ Algunos elementos no se crearon correctamente';
    END IF;
END $$;

-- ============================================================================
-- FIN DE LA MIGRACIÓN
-- ============================================================================
