-- ============================================================
-- FIX: Trigger de autenticación de Supabase Auth
-- Ejecutar en SQL Editor → Run
-- ============================================================

-- 1. Eliminar trigger anterior
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 2. Reemplazar función con versión más robusta
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (
    id,
    email,
    first_name,
    avatar_url,
    is_active,
    last_login_at,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      split_part(COALESCE(NEW.email, ''), '@', 1)
    ),
    NEW.raw_user_meta_data->>'avatar_url',
    TRUE,
    NOW(),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email        = COALESCE(EXCLUDED.email, public.users.email),
    avatar_url   = COALESCE(EXCLUDED.avatar_url, public.users.avatar_url),
    last_login_at = NOW(),
    updated_at   = NOW();

  RETURN NEW;

EXCEPTION
  WHEN OTHERS THEN
    -- Loggear el error pero no bloquear el login
    RAISE WARNING 'handle_new_user error: % %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

-- 3. Recrear trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 4. Verificar que quedó bien
SELECT
  trigger_name,
  event_object_schema,
  event_object_table,
  action_timing,
  event_manipulation
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
