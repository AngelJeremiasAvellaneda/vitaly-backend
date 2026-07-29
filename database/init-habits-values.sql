-- ============================================================================
-- SCRIPT: Inicializar valores de hábitos
-- ============================================================================

-- Ver estado actual
SELECT 
    id,
    name,
    current_value,
    goal_value,
    goal_unit,
    updated_at
FROM habits
WHERE user_id = '9ddcb87f-3a24-4570-8b80-26ea5b9465f9'
ORDER BY name;

-- Inicializar con valores de ejemplo (50% de la meta)
UPDATE habits
SET 
    current_value = CASE name
        WHEN 'Actividad Física' THEN 15  -- 50% de 30
        WHEN 'Descanso' THEN 7           -- 87.5% de 8
        WHEN 'Hidratación' THEN 4        -- 50% de 8
        WHEN 'Meditación' THEN 10        -- 50% de 20
        ELSE current_value
    END,
    updated_at = NOW()
WHERE user_id = '9ddcb87f-3a24-4570-8b80-26ea5b9465f9';

-- Verificar que se actualizaron
SELECT 
    id,
    name,
    current_value,
    goal_value,
    goal_unit,
    ROUND((current_value / goal_value * 100)::numeric, 0) as percentage,
    updated_at
FROM habits
WHERE user_id = '9ddcb87f-3a24-4570-8b80-26ea5b9465f9'
ORDER BY name;

-- ============================================================================
-- RESULTADO ESPERADO:
-- ============================================================================
-- Actividad Física: 15/30 (50%)
-- Descanso: 7/8 (87%)
-- Hidratación: 4/8 (50%)
-- Meditación: 10/20 (50%)
-- ============================================================================
