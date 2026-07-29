-- ============================================================================
-- VITALY DATABASE SEED DATA
-- Datos iniciales para desarrollo y testing
-- Version: 2.0
-- Last Updated: 2024-02-12
-- ============================================================================

-- ⚠️ IMPORTANTE: Este archivo es solo para desarrollo/testing
-- NO ejecutar en producción con datos reales

-- ============================================================================
-- 1️⃣ SEED: MEDICAL CENTERS (Ejemplos en Lima, Perú)
-- ============================================================================

INSERT INTO medical_centers (
    google_place_id, name, type, address, 
    location, latitude, longitude,
    phone, rating, review_count, opening_hours, services,
    accepts_insurance, insurance_providers, has_parking, wheelchair_accessible, emergency_available
) VALUES
(
    'ChIJ_vitaly_001',
    'Hospital Nacional Edgardo Rebagliati Martins',
    'hospital',
    'Av. Edgardo Rebagliati 490, Jesús María, Lima',
    ST_SetSRID(ST_MakePoint(-77.0514, -12.0725), 4326)::geography,
    -12.0725,
    -77.0514,
    '+51 1 265 4901',
    4.5,
    1250,
    '{"monday":"00:00-23:59","tuesday":"00:00-23:59","wednesday":"00:00-23:59","thursday":"00:00-23:59","friday":"00:00-23:59","saturday":"00:00-23:59","sunday":"00:00-23:59"}'::jsonb,
    ARRAY['Emergencias 24/7','Consulta General','Especialidades','Laboratorio','Rayos X','UCI','Cirugía'],
    true,
    ARRAY['EsSalud','Pacífico','Rimac','La Positiva'],
    true,
    true,
    true
),
(
    'ChIJ_vitaly_002',
    'Clínica San Felipe',
    'clinic',
    'Av. Gregorio Escobedo 650, Jesús María, Lima',
    ST_SetSRID(ST_MakePoint(-77.0456, -12.0789), 4326)::geography,
    -12.0789,
    -77.0456,
    '+51 1 219 0000',
    4.3,
    890,
    '{"monday":"07:00-22:00","tuesday":"07:00-22:00","wednesday":"07:00-22:00","thursday":"07:00-22:00","friday":"07:00-22:00","saturday":"08:00-20:00","sunday":"08:00-14:00"}'::jsonb,
    ARRAY['Medicina General','Pediatría','Ginecología','Cardiología','Traumatología','Laboratorio'],
    true,
    ARRAY['Pacífico','Rimac','Mapfre'],
    true,
    true,
    false
),
(
    'ChIJ_vitaly_003',
    'Farmacia Universal',
    'pharmacy',
    'Av. Arequipa 1234, Lima',
    ST_SetSRID(ST_MakePoint(-77.0364, -12.0864), 4326)::geography,
    -12.0864,
    -77.0364,
    '+51 1 445 6789',
    4.1,
    345,
    '{"monday":"08:00-22:00","tuesday":"08:00-22:00","wednesday":"08:00-22:00","thursday":"08:00-22:00","friday":"08:00-22:00","saturday":"08:00-22:00","sunday":"09:00-21:00"}'::jsonb,
    ARRAY['Medicamentos','Productos de Salud','Delivery','Consulta Farmacéutica'],
    false,
    ARRAY[]::TEXT[],
    true,
    true,
    false
),
(
    'ChIJ_vitaly_004',
    'Laboratorio Clínico ROE',
    'lab',
    'Av. Brasil 935, Jesús María, Lima',
    ST_SetSRID(ST_MakePoint(-77.0489, -12.0698), 4326)::geography,
    -12.0698,
    -77.0489,
    '+51 1 330 0770',
    4.6,
    567,
    '{"monday":"06:00-18:00","tuesday":"06:00-18:00","wednesday":"06:00-18:00","thursday":"06:00-18:00","friday":"06:00-18:00","saturday":"07:00-13:00","sunday":"closed"}'::jsonb,
    ARRAY['Análisis Clínicos','Hemograma','Perfil Lipídico','Glucosa','Hormonas','COVID-19'],
    true,
    ARRAY['EsSalud','Pacífico','Rimac'],
    true,
    true,
    false
),
(
    'ChIJ_vitaly_005',
    'Centro de Emergencias 24H',
    'emergency',
    'Av. Javier Prado Este 1066, San Isidro, Lima',
    ST_SetSRID(ST_MakePoint(-77.0320, -12.0950), 4326)::geography,
    -12.0950,
    -77.0320,
    '+51 1 265 4949',
    4.7,
    2100,
    '{"monday":"00:00-23:59","tuesday":"00:00-23:59","wednesday":"00:00-23:59","thursday":"00:00-23:59","friday":"00:00-23:59","saturday":"00:00-23:59","sunday":"00:00-23:59"}'::jsonb,
    ARRAY['Emergencias','Trauma','Cardiología de Emergencia','Pediatría de Emergencia','Ambulancia'],
    true,
    ARRAY['EsSalud','Pacífico','Rimac','Mapfre','La Positiva'],
    true,
    true,
    true
)
ON CONFLICT (google_place_id) DO NOTHING;

-- ============================================================================
-- 2️⃣ SEED: USUARIO DE PRUEBA (Solo para desarrollo)
-- ============================================================================

-- ⚠️ Desactivar RLS temporalmente para insertar datos de prueba
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE appointments DISABLE ROW LEVEL SECURITY;
ALTER TABLE medications DISABLE ROW LEVEL SECURITY;
ALTER TABLE medication_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE wellness_data DISABLE ROW LEVEL SECURITY;
ALTER TABLE reminders DISABLE ROW LEVEL SECURITY;
ALTER TABLE medical_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE conversations DISABLE ROW LEVEL SECURITY;
ALTER TABLE health_metrics DISABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    test_user_id UUID;
    test_medication_id UUID;
    test_appointment_id UUID;
BEGIN
    -- Generar UUID para el usuario de prueba
    test_user_id := gen_random_uuid();

    -- Crear usuario base
    INSERT INTO users (
        id,
        clerk_id,
        email,
        first_name,
        last_name,
        phone,
        date_of_birth,
        gender,
        blood_type,
        height,
        weight,
        is_active
    )
    VALUES (
        test_user_id,
        'user_test_vitaly_123',
        'test@vitaly.app',
        'Juan',
        'Pérez',
        '+51 900 000 000',
        '1990-05-15',
        'male',
        'O+',
        175,
        70.5,
        true
    )
    ON CONFLICT (email) DO UPDATE
    SET first_name = EXCLUDED.first_name
    RETURNING id INTO test_user_id;

    -- Crear perfil extendido (el trigger lo crea automáticamente, pero lo actualizamos)
    INSERT INTO user_profiles (
        user_id,
        allergies,
        chronic_conditions,
        current_medications,
        emergency_contact_name,
        emergency_contact_phone,
        emergency_contact_relationship,
        insurance_provider,
        insurance_policy_number,
        insurance_valid_until
    )
    VALUES (
        test_user_id,
        ARRAY['Penicilina','Polen'],
        ARRAY['Hipertensión'],
        ARRAY['Losartán 50mg'],
        'María Pérez',
        '+51 900 000 001',
        'Esposa',
        'EsSalud',
        '12345678',
        '2025-12-31'
    )
    ON CONFLICT (user_id) DO UPDATE
    SET allergies = EXCLUDED.allergies,
        chronic_conditions = EXCLUDED.chronic_conditions;

    -- Insertar cita de ejemplo
    INSERT INTO appointments (
        id,
        user_id,
        doctor_name,
        specialty,
        appointment_at,
        place,
        address,
        phone,
        notes,
        status
    )
    VALUES (
        gen_random_uuid(),
        test_user_id,
        'Dr. María González',
        'Medicina General',
        (CURRENT_DATE + INTERVAL '7 days')::date + TIME '10:30:00',
        'Clínica San Felipe',
        'Av. Gregorio Escobedo 650, Jesús María, Lima',
        '+51 1 219 0000',
        'Llevar análisis de sangre',
        'scheduled'
    )
    RETURNING id INTO test_appointment_id;

    -- Insertar medicamento de ejemplo
    INSERT INTO medications (
        id,
        user_id,
        name,
        dosage,
        frequency,
        schedule,
        start_date,
        prescribed_by,
        active,
        reminders,
        stock,
        stock_alert_threshold
    )
    VALUES (
        gen_random_uuid(),
        test_user_id,
        'Losartán',
        '50mg',
        'Una vez al día',
        ARRAY['08:00'],
        CURRENT_DATE - INTERVAL '30 days',
        'Dr. María González',
        true,
        true,
        28,
        5
    )
    RETURNING id INTO test_medication_id;

    -- Insertar logs de medicamento
    INSERT INTO medication_logs (
        medication_id,
        user_id,
        taken_at,
        skipped,
        notes
    )
    VALUES
    (test_medication_id, test_user_id, NOW() - INTERVAL '1 day', false, 'Tomado con desayuno'),
    (test_medication_id, test_user_id, NOW() - INTERVAL '2 days', false, 'Tomado con desayuno'),
    (test_medication_id, test_user_id, NOW() - INTERVAL '3 days', true, 'Olvidé tomarlo');

    -- Insertar datos de bienestar
    INSERT INTO wellness_data (
        user_id,
        date,
        steps,
        sleep_hours,
        water_liters,
        exercise_minutes,
        mood_rating,
        mood_notes,
        weight
    )
    VALUES
    (test_user_id, CURRENT_DATE, 8500, 7.5, 2.3, 30, 4, 'Día productivo', 70.5),
    (test_user_id, CURRENT_DATE - 1, 6200, 6.8, 2.0, 0, 3, 'Día ocupado', 70.8),
    (test_user_id, CURRENT_DATE - 2, 10200, 8.0, 2.5, 45, 5, 'Excelente día', 70.3),
    (test_user_id, CURRENT_DATE - 3, 7800, 7.0, 2.2, 20, 4, 'Buen día', 70.6),
    (test_user_id, CURRENT_DATE - 4, 5500, 6.5, 1.8, 0, 3, 'Día tranquilo', 70.7);

    -- Insertar recordatorio
    INSERT INTO reminders (
        user_id,
        name,
        dosage,
        frequency,
        time,
        days,
        notes,
        active
    )
    VALUES (
        test_user_id,
        'Losartán',
        '50mg',
        'Diario',
        '08:00',
        ARRAY['L','M','X','J','V','S','D'],
        'Tomar con el desayuno',
        true
    );

    -- Insertar historial médico
    INSERT INTO medical_history (
        user_id,
        type,
        date,
        doctor,
        specialty,
        diagnosis,
        treatment,
        notes
    )
    VALUES
    (test_user_id, 'consultation', '2024-01-15', 'Dr. María González', 'Medicina General', 'Hipertensión controlada', 'Continuar con Losartán 50mg', 'Control en 3 meses'),
    (test_user_id, 'vaccination', '2023-12-10', 'Enfermera Ana López', 'Vacunación', 'COVID-19 - Refuerzo', NULL, 'Sin reacciones adversas'),
    (test_user_id, 'lab_result', '2024-01-10', 'Lab ROE', 'Laboratorio', 'Hemograma completo', NULL, 'Valores normales');

    -- Insertar conversación de ejemplo
    INSERT INTO conversations (
        user_id,
        messages,
        symptom_type,
        severity,
        resolved
    )
    VALUES (
        test_user_id,
        '[
            {"role": "user", "content": "Tengo dolor de cabeza desde hace 2 días"},
            {"role": "assistant", "content": "Entiendo que tienes dolor de cabeza. ¿Podrías describirme la intensidad del dolor del 1 al 10?"},
            {"role": "user", "content": "Diría que es un 6"},
            {"role": "assistant", "content": "Un dolor de intensidad 6 es moderado. ¿Has tomado algún medicamento?"}
        ]'::jsonb,
        'headache',
        'medium',
        false
    );

    -- Insertar métricas de salud adicionales
    INSERT INTO health_metrics (
        user_id,
        metric_type,
        value,
        unit,
        measured_at,
        notes
    )
    VALUES
    (test_user_id, 'blood_pressure', 120, 'mmHg (sistólica)', NOW() - INTERVAL '1 day', 'Presión normal'),
    (test_user_id, 'blood_pressure', 80, 'mmHg (diastólica)', NOW() - INTERVAL '1 day', 'Presión normal'),
    (test_user_id, 'heart_rate', 72, 'bpm', NOW() - INTERVAL '1 day', 'Frecuencia normal'),
    (test_user_id, 'glucose', 95, 'mg/dL', NOW() - INTERVAL '2 days', 'Glucosa en ayunas normal'),
    (test_user_id, 'temperature', 36.5, '°C', NOW() - INTERVAL '3 days', 'Temperatura normal');

    RAISE NOTICE '✅ Usuario de prueba creado exitosamente';
    RAISE NOTICE '   ID: %', test_user_id;
    RAISE NOTICE '   Email: test@vitaly.app';
    RAISE NOTICE '   Citas: 1';
    RAISE NOTICE '   Medicamentos: 1';
    RAISE NOTICE '   Datos de bienestar: 5 días';

END $$;

-- ============================================================================
-- 3️⃣ REACTIVAR RLS
-- ============================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE medication_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE wellness_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_metrics ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 4️⃣ VERIFICACIÓN
-- ============================================================================

DO $$
DECLARE
    user_count INTEGER;
    center_count INTEGER;
    appointment_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO center_count FROM medical_centers;
    SELECT COUNT(*) INTO appointment_count FROM appointments;

    RAISE NOTICE '============================================';
    RAISE NOTICE '📊 RESUMEN DE DATOS INSERTADOS';
    RAISE NOTICE '============================================';
    RAISE NOTICE '👥 Usuarios: %', user_count;
    RAISE NOTICE '🏥 Centros médicos: %', center_count;
    RAISE NOTICE '📅 Citas: %', appointment_count;
    RAISE NOTICE '============================================';
    RAISE NOTICE '✅ Seed completado exitosamente';
    RAISE NOTICE '============================================';
END $$;

-- ============================================================================
-- FIN DEL SEED
-- ============================================================================
