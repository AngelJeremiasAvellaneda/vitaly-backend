-- ============================================================================
-- MIGRATION: Sistema de Historial de Hábitos y Reset Diario
-- Fecha: 2026-02-26
-- Descripción: Agrega tabla de historial y campo last_reset_date
-- ============================================================================

-- ============================================================================
-- 1. Agregar campo last_reset_date a habits
-- ============================================================================

ALTER TABLE habits 
ADD COLUMN IF NOT EXISTS last_reset_date DATE DEFAULT CURRENT_DATE;

-- ============================================================================
-- 2. Crear tabla habits_history
-- ============================================================================

CREATE TABLE IF NOT EXISTS habits_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    completed_value DECIMAL(10,2) NOT NULL,
    goal_value DECIMAL(10,2) NOT NULL,
    percentage INTEGER NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
    is_active_day BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_habit_date UNIQUE(habit_id, date)
);

-- Crear índices
CREATE INDEX IF NOT EXISTS idx_habits_history_habit_id ON habits_history(habit_id);
CREATE INDEX IF NOT EXISTS idx_habits_history_user_id ON habits_history(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_history_date ON habits_history(date DESC);
CREATE INDEX IF NOT EXISTS idx_habits_history_user_date ON habits_history(user_id, date DESC);

-- Agregar comentario
COMMENT ON TABLE habits_history IS 'Historial diario de progreso de hábitos';

-- ============================================================================
-- 3. Crear tabla user_settings para configuración de notificaciones
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_settings (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    daily_reminder_enabled BOOLEAN DEFAULT TRUE,
    daily_reminder_time TIME DEFAULT '20:00:00',
    timezone TEXT DEFAULT 'America/Lima',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agregar comentario
COMMENT ON TABLE user_settings IS 'Configuración de usuario para notificaciones y preferencias';

-- ============================================================================
-- 4. Función para guardar historial y resetear hábitos
-- ============================================================================

CREATE OR REPLACE FUNCTION save_habit_history_and_reset()
RETURNS TRIGGER AS $$
DECLARE
    percentage_value INTEGER;
    is_active BOOLEAN;
BEGIN
    -- Solo procesar si es un nuevo día
    IF NEW.last_reset_date < CURRENT_DATE THEN
        -- Calcular porcentaje del día anterior
        percentage_value := LEAST(100, ROUND((OLD.current_value / OLD.goal_value * 100)::numeric, 0));
        
        -- Determinar si fue un día activo (≥80%)
        is_active := percentage_value >= 80;
        
        -- Guardar en historial
        INSERT INTO habits_history (
            habit_id,
            user_id,
            date,
            completed_value,
            goal_value,
            percentage,
            is_active_day
        ) VALUES (
            OLD.id,
            OLD.user_id,
            OLD.last_reset_date,
            OLD.current_value,
            OLD.goal_value,
            percentage_value,
            is_active
        )
        ON CONFLICT (habit_id, date) 
        DO UPDATE SET
            completed_value = EXCLUDED.completed_value,
            goal_value = EXCLUDED.goal_value,
            percentage = EXCLUDED.percentage,
            is_active_day = EXCLUDED.is_active_day;
        
        -- Resetear current_value a 0
        NEW.current_value := 0;
        NEW.last_reset_date := CURRENT_DATE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 5. Crear trigger para reset automático
-- ============================================================================

DROP TRIGGER IF EXISTS trigger_save_habit_history_and_reset ON habits;

CREATE TRIGGER trigger_save_habit_history_and_reset
BEFORE UPDATE ON habits
FOR EACH ROW
WHEN (NEW.last_reset_date < CURRENT_DATE)
EXECUTE FUNCTION save_habit_history_and_reset();

-- ============================================================================
-- 6. Función para obtener estadísticas de hábitos
-- ============================================================================

CREATE OR REPLACE FUNCTION get_habit_stats(p_user_id UUID, p_days INTEGER DEFAULT 30)
RETURNS TABLE (
    total_days INTEGER,
    active_days INTEGER,
    current_streak INTEGER,
    longest_streak INTEGER,
    average_completion DECIMAL
) AS $$
DECLARE
    v_current_streak INTEGER := 0;
    v_longest_streak INTEGER := 0;
    v_temp_streak INTEGER := 0;
    v_date DATE;
    v_total_days INTEGER;
    v_active_days INTEGER;
    v_avg_completion DECIMAL;
BEGIN
    -- Calcular días activos
    SELECT 
        COUNT(DISTINCT date),
        COUNT(DISTINCT date) FILTER (WHERE is_active_day = TRUE)
    INTO v_total_days, v_active_days
    FROM habits_history
    WHERE user_id = p_user_id
        AND date >= CURRENT_DATE - p_days;
    
    -- Calcular racha actual (días consecutivos desde hoy hacia atrás)
    FOR v_date IN 
        SELECT DISTINCT date 
        FROM habits_history 
        WHERE user_id = p_user_id 
        ORDER BY date DESC
    LOOP
        -- Verificar si todos los hábitos del día fueron activos
        IF EXISTS (
            SELECT 1 
            FROM habits_history 
            WHERE user_id = p_user_id 
                AND date = v_date 
            HAVING AVG(percentage::numeric) >= 80
        ) THEN
            v_current_streak := v_current_streak + 1;
        ELSE
            EXIT; -- Romper racha
        END IF;
    END LOOP;
    
    -- Calcular racha más larga (simplificado)
    v_longest_streak := v_current_streak; -- Por ahora, igual a la actual
    
    -- Calcular promedio de completación
    SELECT COALESCE(AVG(percentage), 0)
    INTO v_avg_completion
    FROM habits_history
    WHERE user_id = p_user_id
        AND date >= CURRENT_DATE - p_days;
    
    RETURN QUERY SELECT 
        COALESCE(v_total_days, 0),
        COALESCE(v_active_days, 0),
        v_current_streak,
        v_longest_streak,
        COALESCE(v_avg_completion, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- FIN DE LA MIGRACIÓN
-- ============================================================================

-- Verificar que todo se creó correctamente
SELECT 
    'habits' as table_name,
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'habits' AND column_name = 'last_reset_date') as has_last_reset_date
UNION ALL
SELECT 
    'habits_history' as table_name,
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'habits_history') as exists
UNION ALL
SELECT 
    'user_settings' as table_name,
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_settings') as exists;
