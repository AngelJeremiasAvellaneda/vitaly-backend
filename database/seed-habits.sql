-- ============================================================================
-- SEED: Datos de ejemplo para hábitos
-- Fecha: 2026-02-12
-- Descripción: Inserta hábitos por defecto y métricas de ejemplo
-- IMPORTANTE: Ejecutar DESPUÉS de migration-habits.sql y migration-habits-rls.sql
-- ============================================================================

-- ============================================================================
-- 1. Insertar hábitos por defecto para usuario de prueba
-- ============================================================================

DO $$
DECLARE
    test_user_id UUID;
BEGIN
    -- Buscar usuario de prueba (ajusta el email según tu usuario)
    SELECT id INTO test_user_id 
    FROM users 
    WHERE email = 'test@vitaly.app' 
    LIMIT 1;
    
    IF test_user_id IS NULL THEN
        RAISE NOTICE '⚠️ No se encontró usuario de prueba con email test@vitaly.app';
        RAISE NOTICE '   Puedes cambiar el email en este script o crear el usuario primero';
        RETURN;
    END IF;
    
    RAISE NOTICE '📝 Insertando hábitos para usuario: %', test_user_id;
    
    -- Insertar hábito: Descanso
    INSERT INTO habits (user_id, name, goal_value, goal_unit, current_value, color, icon, active)
    VALUES (
        test_user_id,
        'Descanso',
        8,
        'horas',
        7.5,
        '#9C27B0',
        'moon',
        true
    );
    
    -- Insertar hábito: Actividad Física
    INSERT INTO habits (user_id, name, goal_value, goal_unit, current_value, color, icon, active)
    VALUES (
        test_user_id,
        'Actividad Física',
        30,
        'minutos',
        20,
        '#FF9800',
        'fitness',
        true
    );
    
    -- Insertar hábito: Hidratación
    INSERT INTO habits (user_id, name, goal_value, goal_unit, current_value, color, icon, active)
    VALUES (
        test_user_id,
        'Hidratación',
        8,
        'vasos',
        5,
        '#2196F3',
        'water',
        true
    );
    
    RAISE NOTICE '✅ Hábitos insertados correctamente';
    
    -- ============================================================================
    -- 2. Insertar métricas de ejemplo
    -- ============================================================================
    
    RAISE NOTICE '📊 Insertando métricas de ejemplo...';
    
    -- Métricas de hoy
    INSERT INTO health_metrics (user_id, metric_type, value, unit, date, measured_at, notes)
    VALUES 
    (test_user_id, 'sleep', 7.5, 'horas', CURRENT_DATE, NOW(), 'Buen descanso'),
    (test_user_id, 'exercise', 20, 'minutos', CURRENT_DATE, NOW(), 'Caminata matutina'),
    (test_user_id, 'water', 5, 'vasos', CURRENT_DATE, NOW(), 'Hidratación en progreso');
    
    -- Métricas de ayer
    INSERT INTO health_metrics (user_id, metric_type, value, unit, date, measured_at, notes)
    VALUES 
    (test_user_id, 'sleep', 8, 'horas', CURRENT_DATE - 1, NOW() - INTERVAL '1 day', 'Excelente descanso'),
    (test_user_id, 'exercise', 30, 'minutos', CURRENT_DATE - 1, NOW() - INTERVAL '1 day', 'Ejercicio completo'),
    (test_user_id, 'water', 8, 'vasos', CURRENT_DATE - 1, NOW() - INTERVAL '1 day', 'Meta alcanzada');
    
    -- Métricas de hace 2 días
    INSERT INTO health_metrics (user_id, metric_type, value, unit, date, measured_at, notes)
    VALUES 
    (test_user_id, 'sleep', 6.5, 'horas', CURRENT_DATE - 2, NOW() - INTERVAL '2 days', 'Poco descanso'),
    (test_user_id, 'exercise', 15, 'minutos', CURRENT_DATE - 2, NOW() - INTERVAL '2 days', 'Ejercicio ligero'),
    (test_user_id, 'water', 6, 'vasos', CURRENT_DATE - 2, NOW() - INTERVAL '2 days', 'Hidratación regular');
    
    RAISE NOTICE '✅ Métricas insertadas correctamente';
    
    -- ============================================================================
    -- 3. Resumen
    -- ============================================================================
    
    RAISE NOTICE '==============================================';
    RAISE NOTICE '📊 RESUMEN DE DATOS INSERTADOS';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '👤 Usuario: %', test_user_id;
    RAISE NOTICE '🎯 Hábitos: 3 (Descanso, Actividad Física, Hidratación)';
    RAISE NOTICE '📈 Métricas: 9 (3 días de datos)';
    RAISE NOTICE '==============================================';
    RAISE NOTICE '✅ Seed de hábitos completado';
    RAISE NOTICE '==============================================';
    
END $$;

-- ============================================================================
-- 4. Insertar hábitos para TODOS los usuarios (opcional)
-- ============================================================================

-- Descomenta este bloque si quieres crear hábitos por defecto para todos los usuarios existentes


DO $$
DECLARE
    user_record RECORD;
    habits_created INTEGER := 0;
BEGIN
    RAISE NOTICE '📝 Creando hábitos por defecto para todos los usuarios...';
    
    FOR user_record IN SELECT id FROM users WHERE is_active = TRUE
    LOOP
        -- Descanso
        INSERT INTO habits (user_id, name, goal_value, goal_unit, color, icon)
        VALUES (user_record.id, 'Descanso', 8, 'horas', '#9C27B0', 'moon');
        
        -- Actividad Física
        INSERT INTO habits (user_id, name, goal_value, goal_unit, color, icon)
        VALUES (user_record.id, 'Actividad Física', 30, 'minutos', '#FF9800', 'fitness');
        
        -- Hidratación
        INSERT INTO habits (user_id, name, goal_value, goal_unit, color, icon)
        VALUES (user_record.id, 'Hidratación', 8, 'vasos', '#2196F3', 'water');
        
        habits_created := habits_created + 3;
    END LOOP;
    
    RAISE NOTICE '✅ Hábitos creados para todos los usuarios: %', habits_created;
END $$;


-- ============================================================================
-- FIN DEL SEED
-- ============================================================================
