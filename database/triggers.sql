-- ============================================================================
-- VITALY DATABASE TRIGGERS
-- PostgreSQL 14+ / Supabase Compatible
-- Version: 2.0
-- Last Updated: 2024-02-12
-- ============================================================================

-- ============================================================================
-- 1. AUTO UPDATE updated_at
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Eliminar triggers existentes (idempotente)
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
DROP TRIGGER IF EXISTS update_appointments_updated_at ON appointments;
DROP TRIGGER IF EXISTS update_medical_centers_updated_at ON medical_centers;
DROP TRIGGER IF EXISTS update_conversations_updated_at ON conversations;
DROP TRIGGER IF EXISTS update_medications_updated_at ON medications;
DROP TRIGGER IF EXISTS update_wellness_data_updated_at ON wellness_data;
DROP TRIGGER IF EXISTS update_reminders_updated_at ON reminders;
DROP TRIGGER IF EXISTS update_medical_history_updated_at ON medical_history;

-- Crear triggers
CREATE TRIGGER update_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON user_profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
BEFORE UPDATE ON appointments
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_medical_centers_updated_at
BEFORE UPDATE ON medical_centers
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conversations_updated_at
BEFORE UPDATE ON conversations
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_medications_updated_at
BEFORE UPDATE ON medications
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wellness_data_updated_at
BEFORE UPDATE ON wellness_data
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reminders_updated_at
BEFORE UPDATE ON reminders
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_medical_history_updated_at
BEFORE UPDATE ON medical_history
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 2. CREAR PERFIL AUTOMÁTICO AL CREAR USUARIO
-- ============================================================================

CREATE OR REPLACE FUNCTION create_user_profile()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO user_profiles (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS create_user_profile_trigger ON users;

CREATE TRIGGER create_user_profile_trigger
AFTER INSERT ON users
FOR EACH ROW EXECUTE FUNCTION create_user_profile();

-- ============================================================================
-- 3. ACTUALIZAR STOCK DE MEDICAMENTO AL REGISTRAR TOMA
-- ============================================================================

CREATE OR REPLACE FUNCTION update_medication_stock()
RETURNS TRIGGER AS $$
BEGIN
    -- Solo reducir stock si no fue saltado y hay stock disponible
    IF NEW.skipped = FALSE THEN
        UPDATE medications
        SET stock = CASE
                        WHEN stock IS NULL THEN NULL
                        WHEN stock > 0 THEN stock - 1
                        ELSE 0
                    END,
            updated_at = NOW()
        WHERE id = NEW.medication_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS update_medication_stock_trigger ON medication_logs;

CREATE TRIGGER update_medication_stock_trigger
AFTER INSERT ON medication_logs
FOR EACH ROW EXECUTE FUNCTION update_medication_stock();

-- ============================================================================
-- 4. VALIDAR QUE NO SE CREEN CITAS EN EL PASADO
-- ============================================================================

CREATE OR REPLACE FUNCTION validate_appointment_date()
RETURNS TRIGGER AS $$
BEGIN
    -- Permitir un margen de 10 minutos para compensar diferencias de zona horaria
    IF NEW.appointment_at < (NOW() - INTERVAL '10 minutes') THEN
        RAISE EXCEPTION 'No se pueden crear citas en fechas pasadas. Fecha proporcionada: %', NEW.appointment_at;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS validate_appointment_date_trigger ON appointments;

CREATE TRIGGER validate_appointment_date_trigger
BEFORE INSERT ON appointments
FOR EACH ROW EXECUTE FUNCTION validate_appointment_date();

-- ============================================================================
-- 5. PROGRAMAR RECORDATORIO 24H ANTES DE CITA
-- ============================================================================

CREATE OR REPLACE FUNCTION schedule_appointment_reminder()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'scheduled'
       AND NEW.reminder_sent = FALSE
       AND NEW.appointment_at > NOW() + INTERVAL '1 hour'
    THEN
        INSERT INTO notifications (
            user_id,
            type,
            title,
            body,
            scheduled_for,
            data
        )
        VALUES (
            NEW.user_id,
            'appointment_reminder',
            'Recordatorio de Cita',
            'Tienes una cita con ' || NEW.doctor_name ||
            ' el ' || TO_CHAR(NEW.appointment_at, 'DD/MM/YYYY HH24:MI'),
            NEW.appointment_at - INTERVAL '24 hours',
            jsonb_build_object(
                'appointmentId', NEW.id,
                'doctorName', NEW.doctor_name,
                'specialty', NEW.specialty,
                'place', NEW.place
            )
        )
        ON CONFLICT DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS schedule_appointment_reminder_trigger ON appointments;

CREATE TRIGGER schedule_appointment_reminder_trigger
AFTER INSERT ON appointments
FOR EACH ROW EXECUTE FUNCTION schedule_appointment_reminder();

-- ============================================================================
-- 6. MARCAR RECORDATORIO COMO ENVIADO
-- ============================================================================

CREATE OR REPLACE FUNCTION mark_reminder_sent()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.sent = TRUE AND (OLD.sent = FALSE OR OLD.sent IS NULL) THEN
        UPDATE appointments
        SET reminder_sent = TRUE,
            updated_at = NOW()
        WHERE id = (NEW.data->>'appointmentId')::UUID
        AND reminder_sent = FALSE;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS mark_reminder_sent_trigger ON notifications;

CREATE TRIGGER mark_reminder_sent_trigger
AFTER UPDATE OF sent ON notifications
FOR EACH ROW
WHEN (NEW.type = 'appointment_reminder')
EXECUTE FUNCTION mark_reminder_sent();

-- ============================================================================
-- 7. CALCULAR SCORE DE BIENESTAR AUTOMÁTICAMENTE
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_wellness_score()
RETURNS TRIGGER AS $$
DECLARE
    sleep_score INTEGER;
    water_score INTEGER;
    exercise_score INTEGER;
    mood_score INTEGER;
BEGIN
    -- Calcular score de sueño (0-25 puntos)
    sleep_score := CASE
        WHEN NEW.sleep_hours BETWEEN 7 AND 9 THEN 25
        WHEN NEW.sleep_hours BETWEEN 6 AND 6.9 THEN 20
        WHEN NEW.sleep_hours BETWEEN 5 AND 5.9 THEN 15
        WHEN NEW.sleep_hours BETWEEN 4 AND 4.9 THEN 10
        ELSE 5
    END;

    -- Calcular score de hidratación (0-25 puntos)
    water_score := CASE
        WHEN NEW.water_liters >= 2.5 THEN 25
        WHEN NEW.water_liters BETWEEN 2 AND 2.4 THEN 20
        WHEN NEW.water_liters BETWEEN 1.5 AND 1.9 THEN 15
        WHEN NEW.water_liters BETWEEN 1 AND 1.4 THEN 10
        ELSE 5
    END;

    -- Calcular score de ejercicio (0-25 puntos)
    exercise_score := CASE
        WHEN NEW.exercise_minutes >= 60 THEN 25
        WHEN NEW.exercise_minutes >= 30 THEN 20
        WHEN NEW.exercise_minutes >= 20 THEN 15
        WHEN NEW.exercise_minutes >= 10 THEN 10
        ELSE 5
    END;

    -- Calcular score de ánimo (0-25 puntos)
    mood_score := COALESCE(NEW.mood_rating * 5, 15);

    -- Calcular score total (0-100)
    NEW.score := sleep_score + water_score + exercise_score + mood_score;

    -- Asegurar que esté en rango válido
    IF NEW.score > 100 THEN
        NEW.score := 100;
    ELSIF NEW.score < 0 THEN
        NEW.score := 0;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS calculate_wellness_score_trigger ON wellness_data;

CREATE TRIGGER calculate_wellness_score_trigger
BEFORE INSERT OR UPDATE ON wellness_data
FOR EACH ROW EXECUTE FUNCTION calculate_wellness_score();

-- ============================================================================
-- 8. ALERTA DE STOCK BAJO DE MEDICAMENTO
-- ============================================================================

CREATE OR REPLACE FUNCTION check_medication_low_stock()
RETURNS TRIGGER AS $$
BEGIN
    -- Si el stock es bajo y el medicamento está activo, crear notificación
    IF NEW.stock IS NOT NULL 
       AND NEW.stock <= COALESCE(NEW.stock_alert_threshold, 5)
       AND NEW.stock > 0
       AND NEW.active = TRUE
       AND (OLD.stock IS NULL OR OLD.stock > COALESCE(NEW.stock_alert_threshold, 5))
    THEN
        INSERT INTO notifications (
            user_id,
            type,
            title,
            body,
            scheduled_for,
            data
        )
        VALUES (
            NEW.user_id,
            'alert',
            'Stock Bajo de Medicamento',
            'Te quedan solo ' || NEW.stock || ' unidades de ' || NEW.name || '. Considera reabastecerte pronto.',
            NOW(),
            jsonb_build_object(
                'medicationId', NEW.id,
                'medicationName', NEW.name,
                'currentStock', NEW.stock
            )
        )
        ON CONFLICT DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS check_medication_low_stock_trigger ON medications;

CREATE TRIGGER check_medication_low_stock_trigger
AFTER UPDATE OF stock ON medications
FOR EACH ROW EXECUTE FUNCTION check_medication_low_stock();

-- ============================================================================
-- 9. ACTUALIZAR LAST_LOGIN_AT
-- ============================================================================

CREATE OR REPLACE FUNCTION update_last_login()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_login_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Este trigger se activaría desde el backend cuando el usuario hace login
-- Por ahora solo definimos la función

-- ============================================================================
-- 📝 COMENTARIOS
-- ============================================================================

COMMENT ON FUNCTION update_updated_at_column() IS 
'Actualiza automáticamente el campo updated_at en cada UPDATE';

COMMENT ON FUNCTION create_user_profile() IS 
'Crea automáticamente un perfil extendido cuando se crea un usuario';

COMMENT ON FUNCTION update_medication_stock() IS 
'Reduce el stock de medicamento cuando se registra una toma';

COMMENT ON FUNCTION validate_appointment_date() IS 
'Valida que no se puedan crear citas en fechas pasadas';

COMMENT ON FUNCTION schedule_appointment_reminder() IS 
'Programa automáticamente un recordatorio 24h antes de la cita';

COMMENT ON FUNCTION mark_reminder_sent() IS 
'Marca la cita como reminder_sent cuando se envía la notificación';

COMMENT ON FUNCTION calculate_wellness_score() IS 
'Calcula automáticamente el score de bienestar (0-100) basado en métricas';

COMMENT ON FUNCTION check_medication_low_stock() IS 
'Crea una notificación cuando el stock de medicamento está bajo';

-- ============================================================================
-- FIN DE TRIGGERS
-- ============================================================================
