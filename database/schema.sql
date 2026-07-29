-- ============================================================================
-- VITALY DATABASE SCHEMA
-- PostgreSQL 14+ / Supabase (PostGIS Optimized)
-- Version: 2.0
-- Last Updated: 2024-02-12
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- Para gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================================================
-- USERS TABLE
-- Nota: id referencia auth.users.id de Supabase Auth (UUID)
-- ============================================================================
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

-- ============================================================================
-- USER PROFILES
-- ============================================================================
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

-- ============================================================================
-- CONVERSATIONS
-- ============================================================================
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
CREATE INDEX IF NOT EXISTS idx_conversations_severity ON conversations(severity) WHERE severity IS NOT NULL;

-- ============================================================================
-- APPOINTMENTS
-- ============================================================================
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

-- ============================================================================
-- MEDICAL CENTERS
-- ============================================================================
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

CREATE INDEX IF NOT EXISTS idx_medical_centers_location 
ON medical_centers USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_medical_centers_type 
ON medical_centers(type);

CREATE INDEX IF NOT EXISTS idx_medical_centers_rating 
ON medical_centers(rating DESC) WHERE rating IS NOT NULL;

-- ============================================================================
-- MEDICATIONS
-- ============================================================================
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
CREATE INDEX IF NOT EXISTS idx_medications_start_date ON medications(start_date);
CREATE INDEX IF NOT EXISTS idx_medications_low_stock ON medications(stock) WHERE stock IS NOT NULL AND stock <= 5;

-- ============================================================================
-- MEDICATION LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS medication_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medication_id UUID NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    taken_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    skipped BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medication_logs_medication_id ON medication_logs(medication_id);
CREATE INDEX IF NOT EXISTS idx_medication_logs_user_id ON medication_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_medication_logs_taken_at ON medication_logs(taken_at DESC);

-- ============================================================================
-- WELLNESS DATA
-- ============================================================================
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
CREATE INDEX IF NOT EXISTS idx_wellness_data_score ON wellness_data(score DESC) WHERE score IS NOT NULL;

-- ============================================================================
-- REMINDERS
-- ============================================================================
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
    notification_ids TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_active ON reminders(active) WHERE active = TRUE;
CREATE INDEX IF NOT EXISTS idx_reminders_time ON reminders(time);

-- ============================================================================
-- MEDICAL HISTORY
-- ============================================================================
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
CREATE INDEX IF NOT EXISTS idx_medical_history_type ON medical_history(type);
CREATE INDEX IF NOT EXISTS idx_medical_history_user_type ON medical_history(user_id, type);

-- ============================================================================
-- NOTIFICATIONS
-- ============================================================================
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
CREATE INDEX IF NOT EXISTS idx_notifications_scheduled_for ON notifications(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_notifications_sent ON notifications(sent) WHERE sent = FALSE;
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read) WHERE read = FALSE;

-- ============================================================================
-- HEALTH METRICS (Nueva tabla para métricas adicionales)
-- ============================================================================
CREATE TABLE IF NOT EXISTS health_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    metric_type TEXT NOT NULL CHECK (
        metric_type IN ('blood_pressure', 'heart_rate', 'glucose', 'temperature', 'oxygen_saturation', 'bmi')
    ),
    value DECIMAL(10,2) NOT NULL,
    unit TEXT NOT NULL,
    measured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_health_metrics_user_id ON health_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_health_metrics_type ON health_metrics(metric_type);
CREATE INDEX IF NOT EXISTS idx_health_metrics_measured_at ON health_metrics(measured_at DESC);
CREATE INDEX IF NOT EXISTS idx_health_metrics_user_type_date ON health_metrics(user_id, metric_type, measured_at DESC);

-- ============================================================================
-- COMENTARIOS Y DOCUMENTACIÓN
-- ============================================================================

COMMENT ON TABLE users IS 'Tabla principal de usuarios del sistema';
COMMENT ON TABLE user_profiles IS 'Perfiles extendidos con información médica';
COMMENT ON TABLE appointments IS 'Citas médicas programadas';
COMMENT ON TABLE medical_centers IS 'Centros médicos, clínicas, farmacias y laboratorios';
COMMENT ON TABLE conversations IS 'Historial de conversaciones con IA médica';
COMMENT ON TABLE medications IS 'Medicamentos activos del usuario';
COMMENT ON TABLE medication_logs IS 'Registro de tomas de medicamentos';
COMMENT ON TABLE wellness_data IS 'Datos diarios de bienestar y salud';
COMMENT ON TABLE reminders IS 'Recordatorios de medicamentos y actividades';
COMMENT ON TABLE medical_history IS 'Historial médico completo';
COMMENT ON TABLE notifications IS 'Notificaciones programadas y enviadas';
COMMENT ON TABLE health_metrics IS 'Métricas de salud adicionales (presión, glucosa, etc.)';

-- ============================================================================
-- FIN DEL SCHEMA
-- ============================================================================
