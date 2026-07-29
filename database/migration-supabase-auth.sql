-- ============================================================================
-- MIGRACIÓN: Clerk → Supabase Auth
-- Ejecutar UNA SOLA VEZ en el SQL Editor de Supabase
-- ============================================================================

-- 1. Eliminar columna clerk_id (ya no se usa)
ALTER TABLE users DROP COLUMN IF EXISTS clerk_id;

-- 2. Asegurar que el id de users referencia auth.users
--    (Supabase Auth crea usuarios en auth.users automáticamente al hacer OAuth)
--    Si la FK no existe, agregarla:
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_type = 'FOREIGN KEY'
      AND table_name = 'users'
      AND constraint_name = 'users_id_fkey'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_id_fkey
      FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 3. Trigger para crear fila en public.users automáticamente
--    cuando un usuario se registra con Supabase Auth (Google OAuth)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, first_name, avatar_url, is_active, last_login_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url',
    TRUE,
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.users.avatar_url),
    last_login_at = NOW(),
    updated_at = NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Eliminar trigger anterior si existe
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Crear trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. RLS: asegurar políticas para Supabase Auth
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON users;
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (auth.uid() = id);

-- El backend usa service_role, que bypasea RLS. Solo el frontend directo necesita estas políticas.

-- ============================================================================
-- FIN DE MIGRACIÓN
-- ============================================================================
