-- ============================================================================
-- VITALY — SETUP COMPLETO DE BASE DE DATOS
-- Ejecutar UNA SOLA VEZ en el SQL Editor de Supabase
-- Proyecto: ouypnwiotzuweaneysvb.supabase.co
-- ============================================================================

-- ============================================================
-- 0. EXTENSIONES
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================================
-- 1. TABLAS
-- ============================================================

-- USERS (id = auth.users.id de Supabase Auth)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    first_name TEXT,
    last_name TEXT,
    phone TEXT,
    date_of_birth DATE,
    gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
    blood_type TEXT CHECK (blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    height INTEGER CHECK (height > 0 AND height < 300),
    weight DECIMAL(5,2) CHECK (weight > 0 AND weight < 500),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- USER PROFILES
CREATE TABLE IF NOT EXISTS user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    allergies TEXT[],
    chronic_conditions TEXT[],
    current_medications TEXT[],
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    emergency_contact_relationship TEXT,
    insurance_provider TEXT,
    insurance_policy_number TEXT,
    insurance_valid_until DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- CONVERSATIONS
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    messages JSONB NOT NULL DEFAULT '[]'::jsonb,
    symptom_type TEXT,
    severity TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    resolved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created_at ON conversations(created_at DESC);

-- APPOINTMENTS
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_name TEXT NOT NULL,
    specialty TEXT,
    appointment_at TIMESTAMPTZ NOT NULL,
    place TEXT NOT NULL,
    place_id TEXT,
    location GEOGRAPHY(Point, 4326),
    address TEXT,
    phone TEXT,
    notes TEXT,
    status TEXT DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')),
    reminder_sent BOOLEAN DEFAULT FALSE,
    related_symptom TEXT,
    related_conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_appointment_at ON appointments(appointment_at);
CREATE INDEX IF NOT EXISTS idx_appointments_location ON appointments USING GIST (location);

-- MEDICAL CENTERS
CREATE TABLE IF NOT EXISTS medical_centers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_place_id TEXT UNIQUE,
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('hospital', 'clinic', 'pharmacy', 'lab', 'emergency')),
    address TEXT NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    phone TEXT,
    email TEXT,
    website TEXT,
    rating DECIMAL(2,1) CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER DEFAULT 0 CHECK (review_count >= 0),
    opening_hours JSONB,
    services TEXT[],
    specialties TEXT[],
    accepts_insurance BOOLEAN DEFAULT FALSE,
    insurance_providers TEXT[],
    has_parking BOOLEAN DEFAULT FALSE,
    wheelchair_accessible BOOLEAN DEFAULT FALSE,
    emergency_available BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_medical_centers_location ON medical_centers USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_medical_centers_type ON medical_centers(type);

-- MEDICATIONS
CREATE TABLE IF NOT EXISTS medications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    dosage TEXT NOT NULL,
    frequency TEXT NOT NULL,
    schedule TEXT[] DEFAULT ARRAY[]::TEXT[],
    start_date DATE NOT NULL,
    end_date DATE,
    notes TEXT,
    prescribed_by TEXT,
    active BOOLEAN DEFAULT TRUE,
    reminders BOOLEAN DEFAULT TRUE,
    stock INTEGER CHECK (stock >= 0),
    stock_alert_threshold INTEGER DEFAULT 5,
    refill_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT valid_date_range CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS idx_medications_user_id ON medications(user_id);
CREATE INDEX IF NOT EXISTS idx_medications_active ON medications(active) WHERE active = TRUE;

-- MEDICATION LOGS
CREATE TABLE IF NOT EXISTS medication_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medication_id UUID NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    taken_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    skipped BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_medication_logs_user_id ON medication_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_medication_logs_taken_at ON medication_logs(taken_at DESC);

-- WELLNESS DATA
CREATE TABLE IF NOT EXISTS wellness_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    score INTEGER CHECK (score BETWEEN 0 AND 100),
    steps INTEGER DEFAULT 0 CHECK (steps >= 0),
    sleep_hours DECIMAL(3,1) DEFAULT 0 CHECK (sleep_hours >= 0 AND sleep_hours <= 24),
    water_liters DECIMAL(3,1) DEFAULT 0 CHECK (water_liters >= 0 AND water_liters <= 20),
    exercise_minutes INTEGER DEFAULT 0 CHECK (exercise_minutes >= 0 AND exercise_minutes <= 1440),
    mood_rating INTEGER CHECK (mood_rating BETWEEN 1 AND 5),
    mood_notes TEXT,
    weight DECIMAL(5,2) CHECK (weight > 0 AND weight < 500),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_date UNIQUE(user_id, date)
);
CREATE INDEX IF NOT EXISTS idx_wellness_data_user_id ON wellness_data(user_id);
CREATE INDEX IF NOT EXISTS idx_wellness_data_date ON wellness_data(date DESC);

-- REMINDERS
CREATE TABLE IF NOT EXISTS reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    dosage TEXT,
    frequency TEXT NOT NULL,
    time TIME NOT NULL,
    days TEXT[] DEFAULT ARRAY['L','M','X','J','V','S','D']::TEXT[],
    notes TEXT,
    active BOOLEAN DEFAULT TRUE,
    completed BOOLEAN DEFAULT FALSE,
    completed_date DATE,
    notification_ids TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_active ON reminders(active) WHERE active = TRUE;

-- MEDICAL HISTORY
CREATE TABLE IF NOT EXISTS medical_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (
        type IN ('consultation', 'vaccination', 'lab_result', 'surgery', 'hospitalization', 'allergy', 'condition')
    ),
    date DATE NOT NULL,
    doctor TEXT,
    specialty TEXT,
    diagnosis TEXT,
    treatment TEXT,
    notes TEXT,
    file_url TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_medical_history_user_id ON medical_history(user_id);
CREATE INDEX IF NOT EXISTS idx_medical_history_date ON medical_history(date DESC);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (
        type IN ('appointment_reminder', 'medication_reminder', 'wellness_tip', 'alert', 'system')
    ),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    scheduled_for TIMESTAMPTZ NOT NULL,
    sent BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMPTZ,
    read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    data JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read) WHERE read = FALSE;

-- HEALTH METRICS
CREATE TABLE IF NOT EXISTS health_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    metric_type TEXT NOT NULL CHECK (
        metric_type IN (
            'sleep', 'exercise', 'water', 'weight', 'steps',
            'blood_pressure', 'heart_rate', 'glucose',
            'temperature', 'oxygen_saturation', 'bmi'
        )
    ),
    value DECIMAL(10,2) NOT NULL,
    unit TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    measured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_health_metrics_user_id ON health_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_health_metrics_type ON health_metrics(metric_type);
CREATE INDEX IF NOT EXISTS idx_health_metrics_date ON health_metrics(date DESC);

-- HABITS
CREATE TABLE IF NOT EXISTS habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    goal_value DECIMAL(10,2) NOT NULL,
    goal_unit TEXT NOT NULL,
    current_value DECIMAL(10,2) DEFAULT 0,
    color TEXT DEFAULT '#4CAF50',
    icon TEXT,
    active BOOLEAN DEFAULT TRUE,
    last_reset_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_active ON habits(active) WHERE active = TRUE;

-- HABITS HISTORY
CREATE TABLE IF NOT EXISTS habits_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    value DECIMAL(10,2) NOT NULL DEFAULT 0,
    goal_value DECIMAL(10,2) NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_habit_date UNIQUE(habit_id, date)
);
CREATE INDEX IF NOT EXISTS idx_habits_history_user_id ON habits_history(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_history_date ON habits_history(date DESC);

-- WELLNESS GOALS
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
CREATE INDEX IF NOT EXISTS idx_wellness_goals_user_id ON wellness_goals(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_goal_per_user
    ON wellness_goals(user_id) WHERE status = 'active';

-- USER SETTINGS
CREATE TABLE IF NOT EXISTS user_settings (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    daily_reminder_enabled BOOLEAN DEFAULT TRUE,
    daily_reminder_time TIME DEFAULT '20:00:00',
    timezone TEXT DEFAULT 'America/Lima',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. TRIGGER: AUTO-CREAR FILA EN public.users AL HACER OAuth
-- ============================================================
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 3. TRIGGER: updated_at automático
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_appointments_updated_at ON appointments;
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_medications_updated_at ON medications;
CREATE TRIGGER update_medications_updated_at BEFORE UPDATE ON medications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_wellness_data_updated_at ON wellness_data;
CREATE TRIGGER update_wellness_data_updated_at BEFORE UPDATE ON wellness_data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reminders_updated_at ON reminders;
CREATE TRIGGER update_reminders_updated_at BEFORE UPDATE ON reminders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_habits_updated_at ON habits;
CREATE TRIGGER update_habits_updated_at BEFORE UPDATE ON habits
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- 4. TRIGGER: Auto-crear user_profile al crear usuario
-- ============================================================
CREATE OR REPLACE FUNCTION create_user_profile()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO user_profiles (user_id) VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS create_user_profile_trigger ON users;
CREATE TRIGGER create_user_profile_trigger
    AFTER INSERT ON users
    FOR EACH ROW EXECUTE FUNCTION create_user_profile();

-- ============================================================
-- 5. FUNCIÓN: Reset automático de hábitos (llamada por backend)
-- ============================================================
CREATE OR REPLACE FUNCTION get_reminders_with_auto_reset(p_user_id UUID)
RETURNS SETOF reminders AS $$
DECLARE
    today DATE := CURRENT_DATE;
BEGIN
    -- Reset de recordatorios completados de días anteriores
    UPDATE reminders
    SET completed = FALSE, completed_date = NULL
    WHERE user_id = p_user_id
      AND completed = TRUE
      AND completed_date < today;

    RETURN QUERY
    SELECT * FROM reminders
    WHERE user_id = p_user_id
      AND active = TRUE
    ORDER BY time ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- 6. FUNCIÓN: Estadísticas de hábitos
-- ============================================================
CREATE OR REPLACE FUNCTION get_habit_stats(p_user_id UUID, p_days INTEGER DEFAULT 30)
RETURNS TABLE(
    total_habits BIGINT,
    avg_completion NUMERIC,
    best_streak INTEGER,
    current_streak INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(DISTINCT h.id)::BIGINT AS total_habits,
        ROUND(AVG(
            CASE WHEN hh.goal_value > 0
                 THEN LEAST(hh.value / hh.goal_value * 100, 100)
                 ELSE 0 END
        ), 1) AS avg_completion,
        0 AS best_streak,
        0 AS current_streak
    FROM habits h
    LEFT JOIN habits_history hh ON h.id = hh.habit_id
        AND hh.date >= CURRENT_DATE - (p_days || ' days')::INTERVAL
    WHERE h.user_id = p_user_id
      AND h.active = TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- 7. RLS — Row Level Security
-- ============================================================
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
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habits_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE wellness_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Users
DROP POLICY IF EXISTS "users_select_own" ON users;
DROP POLICY IF EXISTS "users_update_own" ON users;
DROP POLICY IF EXISTS "users_insert_own" ON users;
CREATE POLICY "users_select_own" ON users FOR SELECT USING (id = auth.uid());
CREATE POLICY "users_update_own" ON users FOR UPDATE USING (id = auth.uid());
CREATE POLICY "users_insert_own" ON users FOR INSERT WITH CHECK (id = auth.uid());

-- Todas las demás tablas de usuario: propietario tiene acceso total
CREATE POLICY "own_profiles" ON user_profiles FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_appointments" ON appointments FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_conversations" ON conversations FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_medications" ON medications FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_medication_logs" ON medication_logs FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_wellness_data" ON wellness_data FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_reminders" ON reminders FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_medical_history" ON medical_history FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_health_metrics" ON health_metrics FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_habits" ON habits FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_habits_history" ON habits_history FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_wellness_goals" ON wellness_goals FOR ALL USING (user_id = auth.uid());
CREATE POLICY "own_user_settings" ON user_settings FOR ALL USING (user_id = auth.uid());

-- Notifications: ver y actualizar las propias, el sistema puede insertar
CREATE POLICY "view_own_notifications" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "system_insert_notifications" ON notifications FOR INSERT WITH CHECK (true);

-- Medical centers: lectura pública
CREATE POLICY "public_medical_centers" ON medical_centers FOR SELECT USING (true);

-- ============================================================
-- 8. VERIFICACIÓN FINAL
-- ============================================================
DO $$
DECLARE
    tbl RECORD;
    cnt INTEGER := 0;
BEGIN
    FOR tbl IN
        SELECT tablename FROM pg_tables
        WHERE schemaname = 'public'
          AND tablename IN (
            'users','user_profiles','appointments','conversations',
            'medications','medication_logs','wellness_data','reminders',
            'medical_history','notifications','health_metrics','medical_centers',
            'habits','habits_history','wellness_goals','user_settings'
          )
    LOOP
        cnt := cnt + 1;
        RAISE NOTICE '✅ Tabla creada: %', tbl.tablename;
    END LOOP;
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Total tablas: % / 16', cnt;
    IF cnt = 16 THEN
        RAISE NOTICE '🎉 Setup completo exitoso!';
    ELSE
        RAISE WARNING '⚠️  Faltan tablas. Revisa los errores arriba.';
    END IF;
END $$;

-- ============================================================================
-- FIN DEL SETUP
-- ============================================================================
