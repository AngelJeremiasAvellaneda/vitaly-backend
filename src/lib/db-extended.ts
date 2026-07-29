// ============================================================================
// EXTENDED DATABASE FUNCTIONS
// Funciones adicionales para endpoints faltantes
// ============================================================================

import { getSupabase, getServiceRoleClient } from "./supabase";

// ============================================================================
// HELPER: Validar userId (Supabase Auth ya usa UUIDs nativamente)
// ============================================================================
async function resolveUserId(userId: string): Promise<string | null> {
  if (!userId) return null;
  // Supabase Auth entrega UUIDs directamente
  return userId;
}

// ============================================================================
// APPOINTMENTS - Funciones Extendidas
// ============================================================================

export async function getAppointmentById(appointmentId: string, userId: string) {
  // Resolver userId (puede ser Clerk ID o UUID)
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) {
    console.error("No se pudo resolver userId:", userId);
    return null;
  }

  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }

  const { data, error } = await serviceClient
    .from("appointments")
    .select("*")
    .eq("id", appointmentId)
    .eq("user_id", resolvedId)
    .single();

  if (error) {
    console.error("Error fetching appointment:", error);
    return null;
  }

  return data;
}

export async function updateAppointment(
  appointmentId: string,
  userId: string,
  updates: Record<string, any>
) {
  // Resolver userId (puede ser Clerk ID o UUID)
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) {
    console.error("No se pudo resolver userId:", userId);
    return null;
  }

  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }

  // Transformar date + time a appointment_at si vienen separados
  const dbUpdates: Record<string, any> = { ...updates };
  
  if (updates.date && updates.time) {
    // Combinar fecha y hora en timestamp con zona horaria de Perú (UTC-5)
    dbUpdates.appointment_at = `${updates.date}T${updates.time}:00-05:00`;
    delete dbUpdates.date;
    delete dbUpdates.time;
  }
  
  // Transformar doctorName a doctor_name
  if (updates.doctorName) {
    dbUpdates.doctor_name = updates.doctorName;
    delete dbUpdates.doctorName;
  }
  
  // Transformar location a place
  if (updates.location) {
    dbUpdates.place = updates.location;
    delete dbUpdates.location;
  }

  const { data, error } = await serviceClient
    .from("appointments")
    .update({ ...dbUpdates, updated_at: new Date() })
    .eq("id", appointmentId)
    .eq("user_id", resolvedId)
    .select()
    .single();

  if (error) {
    console.error("Error updating appointment:", error);
    return null;
  }

  return data;
}

export async function deleteAppointment(appointmentId: string, userId: string) {
  // Resolver userId (puede ser Clerk ID o UUID)
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) {
    console.error("No se pudo resolver userId:", userId);
    return null;
  }

  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }

  // Soft delete: cambiar status a cancelled
  const { data, error } = await serviceClient
    .from("appointments")
    .update({ 
      status: "cancelled", 
      updated_at: new Date() 
    })
    .eq("id", appointmentId)
    .eq("user_id", resolvedId)
    .select()
    .single();

  if (error) {
    console.error("Error deleting appointment:", error);
    return null;
  }

  return data;
}

// ============================================================================
// WELLNESS - Funciones Extendidas
// ============================================================================

export async function getWellnessMetrics(userId: string, days: number = 30) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return [];
  }
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const { data, error } = await serviceClient
    .from("health_metrics")
    .select("*")
    .eq("user_id", userId)
    .gte("date", startDate.toISOString().split("T")[0])
    .order("date", { ascending: false });

  if (error) {
    console.error("Error fetching wellness metrics:", error);
    return [];
  }

  return data || [];
}

export async function deleteReminder(reminderId: string, userId: string) {
  // Soft delete: marcar como inactivo
  const supabase = getSupabase();
  const { data, error} = await supabase
    .from("reminders")
    .update({ active: false, updated_at: new Date() })
    .eq("id", reminderId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    console.error("Error deleting reminder:", error);
    return null;
  }

  return data;
}

export async function deleteHabit(habitId: string, userId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("habits")
    .update({ active: false, updated_at: new Date() })
    .eq("id", habitId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    console.error("Error deleting habit:", error);
    return null;
  }

  return data;
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================

export async function createNotification(
  userId: string,
  type: string,
  title: string,
  message: string,
  data?: Record<string, any>
) {
  // Usar service role client para bypass RLS
  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    console.error("Service role client no disponible");
    return null;
  }
  
  // Resolver userId si es Clerk ID
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) {
    console.error("No se pudo resolver userId:", userId);
    return null;
  }
  
  const { data: notification, error } = await serviceClient
    .from("notifications")
    .insert([
      {
        user_id: resolvedId,
        type,
        title,
        body: message, // ✅ La tabla usa 'body', no 'message'
        scheduled_for: new Date(), // Programada para ahora
        data,
        read: false
      }
    ])
    .select()
    .single();

  if (error) {
    console.error("Error creating notification:", error);
    return null;
  }

  return notification;
}

export async function getNotifications(userId: string, unreadOnly: boolean = false) {
  const supabase = getSupabase();
  const resolvedId = await resolveUserId(userId);
  if (!resolvedId) return [];
  
  let query = supabase
    .from("notifications")
    .select("*")
    .eq("user_id", resolvedId);

  if (unreadOnly) {
    query = query.eq("read", false);
  }

  const { data, error } = await query.order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching notifications:", error);
    return [];
  }

  return data || [];
}

export async function markNotificationAsRead(notificationId: string, userId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("notifications")
    .update({ read: true, read_at: new Date() })
    .eq("id", notificationId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    console.error("Error marking notification as read:", error);
    return null;
  }

  return data;
}

export async function markAllNotificationsAsRead(userId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("notifications")
    .update({ read: true, read_at: new Date() })
    .eq("user_id", userId)
    .eq("read", false)
    .select();

  if (error) {
    console.error("Error marking all notifications as read:", error);
    return null;
  }

  return data;
}

export async function deleteNotification(notificationId: string, userId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("notifications")
    .delete()
    .eq("id", notificationId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    console.error("Error deleting notification:", error);
    return null;
  }

  return data;
}

// ============================================================================
// MEDICATIONS - Funciones Extendidas
// ============================================================================

export async function getMedicationById(medicationId: string, userId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("medications")
    .select("*")
    .eq("id", medicationId)
    .eq("user_id", userId)
    .single();

  if (error) {
    console.error("Error fetching medication:", error);
    return null;
  }

  return data;
}

export async function deleteMedication(medicationId: string, userId: string) {
  // Soft delete: marcar como inactivo
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("medications")
    .update({ active: false, updated_at: new Date() })
    .eq("id", medicationId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    console.error("Error deleting medication:", error);
    return null;
  }

  return data;
}

// ============================================================================
// PROFILE - Funciones Extendidas
// ============================================================================

export async function updateUserProfileExtended(
  userId: string,
  updates: {
    first_name?: string;
    last_name?: string;
    avatar_url?: string;
    phone?: string;
    date_of_birth?: string;
    gender?: string;
    blood_type?: string;
    height?: number;
    weight?: number;
    allergies?: string[];
    chronic_conditions?: string[];
    emergency_contact?: Record<string, any>;
    insurance?: Record<string, any>;
  }
) {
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
