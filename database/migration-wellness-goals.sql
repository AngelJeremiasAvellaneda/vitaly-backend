-- ============================================================================
-- WELLNESS GOALS TABLE
-- ============================================================================
-- Tabla para almacenar metas de bienestar con seguimiento de métricas

CREATE TABLE IF NOT EXISTS wellness_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    duration_days INTEGER NOT NULL,
    initial_metrics JSONB NOT NULL,
    target_metrics JSONB,
    final_metrics JSONB,
    status TEXT NOT NULL CHECK (status IN ('active', 'completed', 'cancelled')) DEFAULT 'active',
    completion_percentage DECIMAL(5,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_wellness_goals_user_status ON wellness_goals(user_id, status);
CREATE INDEX IF NOT EXISTS idx_wellness_goals_end_date ON wellness_goals(end_date);
CREATE INDEX IF NOT EXISTS idx_wellness_goals_user_id ON wellness_goals(user_id);

-- Constraint para asegurar solo una meta activa por usuario
-- Nota: PostgreSQL no soporta UNIQUE con WHERE directamente en todas las versiones
-- Usaremos un índice único parcial
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_goal_per_user 
    ON wellness_goals(user_id) 
    WHERE status = 'active';

-- Comentarios
COMMENT ON TABLE wellness_goals IS 'Metas de bienestar con seguimiento de métricas iniciales y finales';
COMMENT ON COLUMN wellness_goals.initial_metrics IS 'Métricas al inicio de la meta (JSON)';
COMMENT ON COLUMN wellness_goals.final_metrics IS 'Métricas al finalizar la meta (JSON)';
COMMENT ON COLUMN wellness_goals.status IS 'Estado: active, completed, cancelled';
COMMENT ON COLUMN wellness_goals.completion_percentage IS 'Porcentaje de éxito (0-100)';
