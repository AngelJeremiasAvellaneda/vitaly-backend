-- ============================================================================
-- MIGRATION: Políticas RLS para tabla habits
-- Fecha: 2026-02-12
-- Descripción: Agrega Row Level Security para la tabla habits
-- IMPORTANTE: Ejecutar DESPUÉS de migration-habits.sql
-- ============================================================================

-- ============================================================================
-- 1. Habilitar RLS en tabla habits
-- ============================================================================

ALTER TABLE habits ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 2. Crear políticas RLS
-- ============================================================================

-- Política: Usuarios pueden ver sus propios hábitos
DROP POLICY IF EXISTS "Users can view own habits" ON habits;
CREATE POLICY "Users can view own habits"
ON habits FOR SELECT
USING (user_id = auth.uid());

-- Política: Usuarios pueden crear sus propios hábitos
DROP POLICY IF EXISTS "Users can create own habits" ON habits;
CREATE POLICY "Users can create own habits"
ON habits FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Política: Usuarios pueden actualizar sus propios hábitos
DROP POLICY IF EXISTS "Users can update own habits" ON habits;
CREATE POLICY "Users can update own habits"
ON habits FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Política: Usuarios pueden eliminar sus propios hábitos
DROP POLICY IF EXISTS "Users can delete own habits" ON habits;
CREATE POLICY "Users can delete own habits"
ON habits FOR DELETE
USING (user_id = auth.uid());

-- ============================================================================
-- 3. Agregar comentarios
-- ============================================================================

COMMENT ON POLICY "Users can view own habits" ON habits IS 
'Los usuarios solo pueden ver sus propios hábitos';

COMMENT ON POLICY "Users can create own habits" ON habits IS 
'Los usuarios solo pueden crear hábitos para sí mismos';

COMMENT ON POLICY "Users can update own habits" ON habits IS 
'Los usuarios solo pueden actualizar sus propios hábitos';

COMMENT ON POLICY "Users can delete own habits" ON habits IS 
'Los usuarios solo pueden eliminar sus propios hábitos';

-- ============================================================================
-- 4. Verificación
-- ============================================================================

DO $$
DECLARE
    rls_enabled BOOLEAN;
    policy_count INTEGER;
BEGIN
    -- Verificar que RLS está habilitado
    SELECT relrowsecurity INTO rls_enabled
    FROM pg_class
    WHERE relname = 'habits';
    
    -- Contar políticas
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE tablename = 'habits';
    
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'VERIFICACIÓN DE RLS PARA HABITS';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'RLS habilitado: %', rls_enabled;
    RAISE NOTICE 'Políticas creadas: %', policy_count;
    RAISE NOTICE '==============================================';
    
    IF rls_enabled AND policy_count = 4 THEN
        RAISE NOTICE '✅ RLS configurado correctamente para habits';
    ELSE
        RAISE WARNING '⚠️ Verificar configuración de RLS';
    END IF;
END $$;

-- ============================================================================
-- FIN DE LA MIGRACIÓN RLS
-- ============================================================================
