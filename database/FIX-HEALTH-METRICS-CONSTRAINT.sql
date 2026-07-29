-- ============================================================
-- FIX: health_metrics metric_type constraint
-- Ejecutar en SQL Editor de Supabase
-- ============================================================

-- 1. Eliminar el constraint viejo
ALTER TABLE health_metrics 
  DROP CONSTRAINT IF EXISTS health_metrics_metric_type_check;

-- 2. Agregar constraint actualizado con TODOS los tipos que usa la app
ALTER TABLE health_metrics
  ADD CONSTRAINT health_metrics_metric_type_check
  CHECK (metric_type IN (
    'blood_pressure',
    'heart_rate', 
    'glucose',
    'temperature',
    'oxygen_saturation',
    'bmi',
    'weight',
    'height',
    'steps',
    'water',
    'sleep',
    'exercise'
  ));

-- 3. Agregar columna value2 si no existe (para presión sistólica/diastólica)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'health_metrics' AND column_name = 'value2'
  ) THEN
    ALTER TABLE health_metrics ADD COLUMN value2 DECIMAL(10,2);
    RAISE NOTICE '✅ Columna value2 agregada';
  ELSE
    RAISE NOTICE 'ℹ️  Columna value2 ya existe';
  END IF;
END $$;

-- 4. Agregar columna date si no existe
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'health_metrics' AND column_name = 'date'
  ) THEN
    ALTER TABLE health_metrics ADD COLUMN date DATE NOT NULL DEFAULT CURRENT_DATE;
    CREATE INDEX IF NOT EXISTS idx_health_metrics_date ON health_metrics(date DESC);
    RAISE NOTICE '✅ Columna date agregada';
  ELSE
    RAISE NOTICE 'ℹ️  Columna date ya existe';
  END IF;
END $$;

-- 5. Verificar
SELECT 
  constraint_name,
  check_clause
FROM information_schema.check_constraints
WHERE constraint_name = 'health_metrics_metric_type_check';

SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'health_metrics'
ORDER BY ordinal_position;
