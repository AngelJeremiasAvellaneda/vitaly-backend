// vitaly-backend/src/lib/db.ts
import { getSupabase, getServiceRoleClient } from "./supabase";

// ============================================================================
// HELPER: Validar UUID (Supabase Auth ya usa UUIDs nativamente)
// ============================================================================
async function resolveUserId(userId: string): Promise<string | null> {
  if (!userId) return null;
  // Supabase Auth entrega UUIDs directamente — no hay traducción necesaria
  return userId;
}

// ============================================================================
// USER SERVICE
// ============================================================================
export async function getOrCreateUser(
  userId: string,
  email: string,
  firstName?: string
) {
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) return null;

  const { data, error } = await serviceClient
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Error fetching user:", error);
    return null;
  }

  if (data) return data;

  const { data: newUser, error: createError } = await serviceClient
    .from("users")
    .insert([{ id: userId, email, first_name: firstName, is_active: true }])
    .select()
    .single();

  if (createError) {
    console.error("Error creating user:", createError);
    return null;
  }

  return newUser;
}

export async function getUserProfile(userId: string) {
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }

  const { data, error } = await serviceClient
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Error fetching profile:", error);
    return null;
  }

  return data ?? null;
}

export async function updateUserProfile(userId: string, updates: Record<string, any>) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("users")
    .update({ ...updates, updated_at: new Date() })
    .eq("id", userId)
    .select()
    .single();

  if (error) {
    console.error("Error updating profile:", error);
    return null;
  }

  return data;
}

// ============================================================================
// CATEGORIES SERVICE
// ============================================================================
export async function getCategories(userId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
    .order("title", { ascending: true });

  if (error) {
    console.error("Error fetching categories:", error);
    return [];
  }

  return data || [];
}

export async function createCategory(userId: string, title: string, color?: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("categories")
    .insert([{ user_id: userId, title, color }])
    .select()
    .single();

  if (error) {
    console.error("Error creating category:", error);
    return null;
  }

  return data;
}

// ============================================================================
// SYMPTOMS SERVICE
// ============================================================================
export async function createSymptom(
  userId: string,
  symptomText: string,
  categoryId?: string,
  aiResponse?: string,
  severity?: number
) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("symptoms")
    .insert([
      {
        user_id: userId,
        symptom_text: symptomText,
        category_id: categoryId || null,
        ai_response: aiResponse,
        severity,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Error creating symptom:", error);
    return null;
  }

  return data;
}

export async function getSymptomHistory(userId: string, limit = 50) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("symptoms")
    .select("*, categories(title, color)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Error fetching symptoms:", error);
    return [];
  }

  return data || [];
}

// ============================================================================
// HEALTH METRICS SERVICE
// ============================================================================
export async function logHealthMetric(
  userId: string,
  metricType: string,
  value: number,
  unit?: string,
  date: string = new Date().toISOString().split("T")[0],
  value2?: number
) {
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }

  // Buscar si ya existe un registro para este tipo y fecha
  const { data: existing } = await serviceClient
    .from("health_metrics")
    .select("id")
    .eq("user_id", userId)
    .eq("metric_type", metricType)
    .eq("date", date)
    .maybeSingle();

  const payload: any = {
    value,
    unit: unit || getDefaultUnit(metricType),
    measured_at: new Date().toISOString(),
  };
  if (value2 !== undefined) payload.value2 = value2;

  if (existing) {
    const { data, error } = await serviceClient
      .from("health_metrics")
      .update(payload)
      .eq("id", existing.id)
      .select()
      .single();

    if (error) {
      console.error("Error updating metric:", error);
      return null;
    }
    return data;
  } else {
    const insertPayload: any = {
      user_id: userId,
      metric_type: metricType,
      value,
      unit: unit || getDefaultUnit(metricType),
      date,
      measured_at: new Date().toISOString(),
    };
    if (value2 !== undefined) insertPayload.value2 = value2;

    const { data, error } = await serviceClient
      .from("health_metrics")
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      console.error("Error inserting metric:", error);
      return null;
    }
    return data;
  }
}

// Helper para obtener unidad por defecto según tipo de métrica
function getDefaultUnit(metricType: string): string {
  const units: Record<string, string> = {
    'blood_pressure': 'mmHg',
    'heart_rate': 'bpm',
    'glucose': 'mg/dL',
    'temperature': '°C',
    'oxygen_saturation': '%',
    'bmi': 'kg/m²',
    'steps': 'steps',
    'water': 'liters',
    'sleep': 'hours',
    'exercise': 'minutes'
  };
  return units[metricType] || 'unit';
}

export async function getHealthMetrics(userId: string, days = 30) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return [];
  }
  
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return [];
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const { data, error } = await serviceClient
    .from("health_metrics")
    .select("*")
    .eq("user_id", resolvedId)
    .gte("date", startDate.toISOString().split("T")[0])
    .order("date", { ascending: false });

  if (error) {
    console.error("Error fetching metrics:", error);
    return [];
  }

  return data || [];
}

// ============================================================================
// HABITS SERVICE
// ============================================================================
export async function createHabit(
  userId: string,
  name: string,
  goalValue: number,
  goalUnit?: string,
  color?: string,
  icon?: string
) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }
  
  const { data, error } = await serviceClient
    .from("habits")
    .insert([{ 
      user_id: userId, 
      name, 
      goal_value: goalValue, 
      goal_unit: goalUnit, 
      color,
      icon 
    }])
    .select()
    .single();

  if (error) {
    console.error("Error creating habit:", error);
    return null;
  }

  return data;
}

export async function getHabits(userId: string) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return [];
  }
  
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return [];
  
  console.log('🔍 [getHabits] Consultando hábitos para resolvedId:', resolvedId);
  
  const { data, error } = await serviceClient
    .from("habits")
    .select("*")
    .eq("user_id", resolvedId)
    .eq("active", true)
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching habits:", error);
    return [];
  }

  console.log('📊 [getHabits] Datos desde DB:', data?.map(h => ({
    id: h.id,
    name: h.name,
    current_value: h.current_value,
    goal_value: h.goal_value,
    updated_at: h.updated_at
  })));

  return data || [];
}

export async function updateHabit(habitId: string, updates: Record<string, any>) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }
  
  console.log('🔄 [updateHabit] Actualizando hábito:', habitId);
  console.log('📝 [updateHabit] Valores a actualizar:', updates);
  
  const { data, error } = await serviceClient
    .from("habits")
    .update({ ...updates, updated_at: new Date() })
    .eq("id", habitId)
    .select()
    .single();

  if (error) {
    console.error("❌ [updateHabit] Error updating habit:", error);
    return null;
  }

  console.log('✅ [updateHabit] Hábito actualizado:', {
    id: data.id,
    name: data.name,
    current_value: data.current_value,
    goal_value: data.goal_value
  });

  return data;
}

// ============================================================================
// REMINDERS SERVICE
// ============================================================================
export async function createReminder(
  userId: string,
  name: string,
  time: string,
  frequency?: string,
  dosage?: string,
  notes?: string
) {
  // Usar service role client para bypass RLS ya que el userId puede ser de Clerk
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }

  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) {
    console.error("No se pudo resolver userId:", userId);
    return null;
  }

  const { data, error} = await serviceClient
    .from("reminders")
    .insert([{ 
      user_id: resolvedId, 
      name, 
      time, 
      frequency: frequency || 'daily', 
      dosage, 
      notes,
      active: true 
    }])
    .select()
    .single();

  if (error) {
    console.error("Error creating reminder:", error);
    return null;
  }

  return data;
}

export async function getReminders(userId: string) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return [];
  }
  
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return [];
  
  // Usar la función SQL que resetea automáticamente los recordatorios del día anterior
  const { data, error } = await serviceClient
    .rpc("get_reminders_with_auto_reset", { p_user_id: resolvedId });

  if (error) {
    console.error("Error fetching reminders:", error);
    return [];
  }

  return data || [];
}

export async function markReminderCompleted(reminderId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("reminders")
    .update({ completed: true, completed_date: new Date().toISOString().split("T")[0] })
    .eq("id", reminderId)
    .select()
    .single();

  if (error) {
    console.error("Error marking reminder completed:", error);
    return null;
  }

  return data;
}

// ============================================================================
// APPOINTMENTS SERVICE
// ============================================================================
export async function createAppointment(
  userId: string,
  doctorName: string,
  appointmentDate: string,
  appointmentTime: string,
  specialty?: string,
  location?: string,
  notes?: string
) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }

  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) {
    console.error("No se pudo resolver userId:", userId);
    return null;
  }

  // Combinar fecha y hora en un timestamp con zona horaria local (UTC-5 para Perú)
  // Esto asegura que PostgreSQL interprete correctamente la hora local
  const appointmentAt = `${appointmentDate}T${appointmentTime}:00-05:00`;

  const { data, error } = await serviceClient
    .from("appointments")
    .insert([
      { 
        user_id: resolvedId, 
        doctor_name: doctorName, 
        specialty, 
        place: location || 'No especificado',
        appointment_at: appointmentAt, 
        notes,
        status: 'scheduled'
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Error creating appointment:", error);
    return null;
  }

  return data;
}

export async function getAppointments(userId: string) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return [];
  }
  
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return [];
  
  const { data, error } = await serviceClient
    .from("appointments")
    .select("*")
    .eq("user_id", resolvedId)
    .neq("status", "cancelled") // ✅ Filtrar citas canceladas
    .order("appointment_at", { ascending: true });

  if (error) {
    console.error("Error fetching appointments:", error);
    return [];
  }

  return data || [];
}

export async function updateAppointmentStatus(appointmentId: string, status: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("appointments")
    .update({ status, updated_at: new Date() })
    .eq("id", appointmentId)
    .select()
    .single();

  if (error) {
    console.error("Error updating appointment:", error);
    return null;
  }

  return data;
}

// ============================================================================
// HEALTH HISTORY SERVICE
// ============================================================================
export async function addHealthHistory(
  userId: string,
  condition: string,
  diagnosisDate?: string,
  notes?: string
) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("medical_history")
    .insert([{ user_id: userId, condition, diagnosis_date: diagnosisDate, notes }])
    .select()
    .single();

  if (error) {
    console.error("Error adding health history:", error);
    return null;
  }

  return data;
}

export async function getHealthHistory(userId: string) {
  const supabase = getSupabase();
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return [];
  
  const { data, error } = await supabase
    .from("medical_history")
    .select("*")
    .eq("user_id", resolvedId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching health history:", error);
    return [];
  }

  return data || [];
}



// ============================================================================
// HABITS HISTORY SERVICE
// ============================================================================
export async function getHabitHistory(userId: string, days = 30) {
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return [];
  }
  
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return [];
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const { data, error } = await serviceClient
    .from("habits_history")
    .select("*")
    .eq("user_id", resolvedId)
    .gte("date", startDate.toISOString().split("T")[0])
    .order("date", { ascending: false });

  if (error) {
    console.error("Error fetching habit history:", error);
    return [];
  }

  return data || [];
}

export async function getHabitStats(userId: string, days = 30) {
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }
  
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return null;
  
  const { data, error } = await serviceClient
    .rpc("get_habit_stats", {
      p_user_id: resolvedId,
      p_days: days
    });

  if (error) {
    console.error("Error fetching habit stats:", error);
    return null;
  }

  return data?.[0] || null;
}

// ============================================================================
// USER SETTINGS SERVICE
// ============================================================================
export async function getUserSettings(userId: string) {
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }
  
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return null;
  
  const { data, error } = await serviceClient
    .from("user_settings")
    .select("*")
    .eq("user_id", resolvedId)
    .maybeSingle();

  if (error) {
    console.error("Error fetching user settings:", error);
    return null;
  }

  // Si no existe, crear con valores por defecto
  if (!data) {
    const { data: newSettings, error: createError } = await serviceClient
      .from("user_settings")
      .insert([{
        user_id: resolvedId,
        daily_reminder_enabled: true,
        daily_reminder_time: "20:00:00",
        timezone: "America/Lima"
      }])
      .select()
      .single();
    
    if (createError) {
      console.error("Error creating user settings:", createError);
      return null;
    }
    
    return newSettings;
  }

  return data;
}

export async function updateUserSettings(userId: string, settings: Record<string, any>) {
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }
  
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return null;
  
  const { data, error } = await serviceClient
    .from("user_settings")
    .upsert({
      user_id: resolvedId,
      ...settings,
      updated_at: new Date()
    })
    .select()
    .single();

  if (error) {
    console.error("Error updating user settings:", error);
    return null;
  }

  return data;
}
