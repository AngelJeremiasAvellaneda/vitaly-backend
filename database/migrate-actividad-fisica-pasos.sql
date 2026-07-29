-- ============================================================
-- Migración: unificar hábitos de pasos
-- Ejecutar en SQL Editor de Supabase
-- ============================================================

-- 1. Eliminar "Pasos Diarios" duplicado (ya lo cubre "Actividad Física")
DELETE FROM habits
WHERE LOWER(name) LIKE '%pasos diarios%';

-- 2. Asegurarse que "Actividad Física" use pasos
UPDATE habits
SET
  goal_value    = 10000,
  goal_unit     = 'pasos',
  current_value = 0,
  updated_at    = NOW()
WHERE LOWER(name) LIKE '%actividad%';

-- 3. Verificar hábitos finales
SELECT id, name, goal_value, goal_unit, current_value
FROM habits
ORDER BY name;
