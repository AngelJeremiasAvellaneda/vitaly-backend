-- ============================================================================
-- VITALY - ROW LEVEL SECURITY (RLS)
-- PostgreSQL 14+ / Supabase Compatible
-- Version: 2.0
-- Last Updated: 2024-02-12
-- ============================================================================

-- ============================================================================
-- 1️⃣ HABILITAR RLS EN TODAS LAS TABLAS
-- ============================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE medication_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE wellness_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_centers ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 2️⃣ USERS - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own user record" ON users;
DROP POLICY IF EXISTS "Users can update own user record" ON users;
DROP POLICY IF EXISTS "Users can insert own user record" ON users;

CREATE POLICY "Users can view own user record"
ON users
FOR SELECT
USING (id = auth.uid());

CREATE POLICY "Users can update own user record"
ON users
FOR UPDATE
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "Users can insert own user record"
ON users
FOR INSERT
WITH CHECK (id = auth.uid());

-- ============================================================================
-- 3️⃣ USER_PROFILES - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own profile" ON user_profiles;

CREATE POLICY "Users manage own profile"
ON user_profiles
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 4️⃣ APPOINTMENTS - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own appointments" ON appointments;

CREATE POLICY "Users manage own appointments"
ON appointments
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 5️⃣ CONVERSATIONS - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own conversations" ON conversations;

CREATE POLICY "Users manage own conversations"
ON conversations
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 6️⃣ MEDICATIONS - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own medications" ON medications;

CREATE POLICY "Users manage own medications"
ON medications
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 7️⃣ MEDICATION_LOGS - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own medication logs" ON medication_logs;

CREATE POLICY "Users manage own medication logs"
ON medication_logs
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 8️⃣ WELLNESS_DATA - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own wellness data" ON wellness_data;

CREATE POLICY "Users manage own wellness data"
ON wellness_data
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 9️⃣ REMINDERS - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own reminders" ON reminders;

CREATE POLICY "Users manage own reminders"
ON reminders
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 🔟 MEDICAL_HISTORY - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own medical history" ON medical_history;

CREATE POLICY "Users manage own medical history"
ON medical_history
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 1️⃣1️⃣ HEALTH_METRICS - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users manage own health metrics" ON health_metrics;

CREATE POLICY "Users manage own health metrics"
ON health_metrics
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 1️⃣2️⃣ NOTIFICATIONS - Políticas
-- ============================================================================

DROP POLICY IF EXISTS "Users view own notifications" ON notifications;
DROP POLICY IF EXISTS "Users update own notifications" ON notifications;
DROP POLICY IF EXISTS "System can insert notifications" ON notifications;

-- Ver propias notificaciones
CREATE POLICY "Users view own notifications"
ON notifications
FOR SELECT
USING (user_id = auth.uid());

-- Actualizar propias notificaciones (marcar como leídas)
CREATE POLICY "Users update own notifications"
ON notifications
FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Sistema puede insertar notificaciones (service_role bypass RLS automáticamente)
CREATE POLICY "System can insert notifications"
ON notifications
FOR INSERT
WITH CHECK (true);

-- ============================================================================
-- 1️⃣3️⃣ MEDICAL_CENTERS - Políticas (Lectura Pública)
-- ============================================================================

DROP POLICY IF EXISTS "Anyone can view medical centers" ON medical_centers;
DROP POLICY IF EXISTS "Service role can manage medical centers" ON medical_centers;

-- Lectura pública
CREATE POLICY "Anyone can view medical centers"
ON medical_centers
FOR SELECT
USING (true);

-- Solo service_role puede escribir (bypass RLS automático)
-- No se necesita policy explícita

-- ============================================================================
-- 🔒 FUNCIONES DE SEGURIDAD ADICIONALES
-- ============================================================================

-- Función para verificar si el usuario es el propietario
CREATE OR REPLACE FUNCTION is_owner(resource_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN resource_user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para verificar si el usuario está activo
CREATE OR REPLACE FUNCTION is_active_user()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM users
        WHERE id = auth.uid()
        AND is_active = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 📊 VISTAS PARA REPORTES (Opcional)
-- ============================================================================

-- Vista de resumen de salud del usuario
CREATE OR REPLACE VIEW user_health_summary AS
SELECT
    u.id AS user_id,
    u.email,
    u.first_name,
    u.last_name,
    u.blood_type,
    up.allergies,
    up.chronic_conditions,
    COUNT(DISTINCT a.id) AS total_appointments,
    COUNT(DISTINCT m.id) AS active_medications,
    AVG(w.score) AS avg_wellness_score
FROM users u
LEFT JOIN user_profiles up ON u.id = up.user_id
LEFT JOIN appointments a ON u.id = a.user_id AND a.status = 'scheduled'
LEFT JOIN medications m ON u.id = m.user_id AND m.active = TRUE
LEFT JOIN wellness_data w ON u.id = w.user_id AND w.date >= CURRENT_DATE - INTERVAL '30 days'
WHERE u.is_active = TRUE
GROUP BY u.id, u.email, u.first_name, u.last_name, u.blood_type, up.allergies, up.chronic_conditions;

-- RLS para la vista
ALTER VIEW user_health_summary SET (security_invoker = true);

-- ============================================================================
-- ✅ VERIFICACIÓN DE RLS
-- ============================================================================

-- Función para verificar que RLS está habilitado
CREATE OR REPLACE FUNCTION verify_rls_enabled()
RETURNS TABLE(table_name TEXT, rls_enabled BOOLEAN) AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.relname::TEXT,
        c.relrowsecurity
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relname IN (
        'users', 'user_profiles', 'appointments', 'conversations',
        'medications', 'medication_logs', 'wellness_data', 'reminders',
        'medical_history', 'notifications', 'health_metrics', 'medical_centers'
    )
    ORDER BY c.relname;
END;
$$ LANGUAGE plpgsql;

-- Ejecutar verificación (comentar en producción)
-- SELECT * FROM verify_rls_enabled();

-- ============================================================================
-- 📝 COMENTARIOS
-- ============================================================================

COMMENT ON POLICY "Users can view own user record" ON users IS 
'Los usuarios solo pueden ver su propio registro';

COMMENT ON POLICY "Users manage own profile" ON user_profiles IS 
'Los usuarios tienen control total sobre su perfil';

COMMENT ON POLICY "Anyone can view medical centers" ON medical_centers IS 
'Los centros médicos son públicos para todos los usuarios autenticados';

-- ============================================================================
-- FIN DE RLS
-- ============================================================================
