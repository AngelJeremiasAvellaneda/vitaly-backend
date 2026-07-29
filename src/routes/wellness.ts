import { Router } from "express";
import {
    createHabit,
    createReminder,
    getHabits,
    getHealthMetrics,
    getReminders,
    logHealthMetric,
    markReminderCompleted,
    updateHabit,
    getHabitHistory,
    getHabitStats,
    getUserSettings,
    updateUserSettings,
} from "../lib/db";
import {
    getWellnessMetrics,
    deleteReminder,
    deleteHabit,
} from "../lib/db-extended";
import { optionalAuth, mapClerkIdToUUID } from "../middleware/auth";
import { ErrorCode } from "../middleware/response";
import { getSupabase, getServiceRoleClient } from "../lib/supabase";

const router = Router();

// ============================================================================
// GET: Wellness Summary (Health metrics + habits + reminders)
// ============================================================================
router.get("/", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const days = parseInt(req.query.days as string) || 7;

    const [metrics, habits, reminders] = await Promise.all([
      getHealthMetrics(userId, days),
      getHabits(userId),
      getReminders(userId),
    ]);

    // Obtener métricas del día actual
    const today = new Date().toISOString().split('T')[0];
    const todayMetrics = metrics.filter((m: any) => m.date === today);

    // Calcular valores agregados para el resumen
    const sleep = todayMetrics.find((m: any) => m.metric_type === 'sleep')?.value || 0;
    const exercise = todayMetrics.find((m: any) => m.metric_type === 'exercise')?.value || 0;
    const water = todayMetrics.find((m: any) => m.metric_type === 'water')?.value || 0;
    const steps = todayMetrics.find((m: any) => m.metric_type === 'steps')?.value || 0;
    const weight = todayMetrics.find((m: any) => m.metric_type === 'weight')?.value || 0;

    // Calcular score simple basado en objetivos
    let score = 0;
    let totalGoals = 0;
    
    // Sleep: objetivo 8 horas
    if (sleep > 0) {
      score += Math.min((sleep / 8) * 100, 100);
      totalGoals++;
    }
    
    // Exercise: objetivo 30 minutos
    if (exercise > 0) {
      score += Math.min((exercise / 30) * 100, 100);
      totalGoals++;
    }
    
    // Water: objetivo 8 vasos (2 litros)
    if (water > 0) {
      score += Math.min((water / 8) * 100, 100);
      totalGoals++;
    }
    
    // Steps: objetivo 10000 pasos
    if (steps > 0) {
      score += Math.min((steps / 10000) * 100, 100);
      totalGoals++;
    }
    
    const finalScore = totalGoals > 0 ? Math.round(score / totalGoals) : 0;

    return res.success({
      score: finalScore,
      sleep,
      exercise,
      water,
      steps,
      weight,
      lastUpdated: new Date().toISOString(),
      metrics,
      habits,
      reminders,
    });
  } catch (err) {
    console.error("Error in GET /wellness:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// GET: Wellness Metrics Only
// ============================================================================
router.get("/metrics", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const days = parseInt(req.query.days as string) || 30;
    const metrics = await getWellnessMetrics(userId, days);
    return res.success(metrics);
  } catch (err) {
    console.error("Error in GET /wellness/metrics:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Log Health Metric
// ============================================================================
router.post("/metrics", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { metricType, value, value2, unit, date } = req.body || {};
    
    if (!metricType) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "metricType es requerido");
    }
    if (value === undefined || value === null) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "value es requerido");
    }

    const metric = await logHealthMetric(userId, metricType, value, unit, date, value2);
    
    if (!metric) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al registrar métrica", 500);
    }

    return res.success(metric, "Métrica registrada exitosamente");
  } catch (err) {
    console.error("Error in POST /wellness/metrics:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Log Wellness Activity (alias para /metrics)
// ============================================================================
router.post("/log", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { type, value, date, metadata } = req.body || {};
    
    if (!type) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "type es requerido");
    }
    if (value === undefined || value === null) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "value es requerido");
    }

    const metric = await logHealthMetric(userId, type, value, metadata?.unit, date);
    
    if (!metric) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al registrar actividad", 500);
    }

    return res.success(metric, "Actividad registrada exitosamente");
  } catch (err) {
    console.error("Error in POST /wellness/log:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// GET: Habits Only
// ============================================================================
router.get("/habits", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    console.log('🔍 [GET /habits] Obteniendo hábitos para userId:', userId);
    const habits = await getHabits(userId);
    
    console.log('📊 [GET /habits] Hábitos encontrados:', habits.length);
    if (habits.length > 0) {
      console.log('📋 [GET /habits] Valores actuales:', habits.map(h => ({
        name: h.name,
        current_value: h.current_value,
        goal_value: h.goal_value
      })));
      
      // Verificar si hay hábitos con current_value = 0
      const habitsWithZero = habits.filter(h => h.current_value === 0);
      if (habitsWithZero.length > 0) {
        console.warn('⚠️ [GET /habits] Hábitos con current_value = 0:', 
          habitsWithZero.map(h => h.name));
      }
    }
    
    return res.success(habits);
  } catch (err) {
    console.error("Error in GET /wellness/habits:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Create Habit
// ============================================================================
router.post("/habits", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { name, goalValue, goalUnit, color, icon } = req.body || {};
    
    if (!name) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "name es requerido");
    }
    if (!goalValue) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "goalValue es requerido");
    }

    const habit = await createHabit(userId, name, goalValue, goalUnit, color, icon);
    
    if (!habit) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al crear hábito", 500);
    }

    return res.success(habit, "Hábito creado exitosamente");
  } catch (err) {
    console.error("Error in POST /wellness/habits:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// PUT: Update Habit Progress
// ============================================================================
router.put("/habits/:habitId", optionalAuth, async (req, res) => {
  try {
    const { habitId } = req.params;
    const { currentValue, current_value, goal_value } = req.body || {};

    console.log('🔄 [PUT /habits/:id] Actualizando hábito:', habitId);
    console.log('📦 [PUT /habits/:id] Body completo:', req.body);
    
    // Aceptar tanto camelCase como snake_case
    const valueToUpdate = currentValue !== undefined ? currentValue : current_value;
    
    console.log('📝 [PUT /habits/:id] Valor a actualizar:', valueToUpdate);

    // Construir objeto de actualización
    const updates: any = {};
    if (valueToUpdate !== undefined) {
      updates.current_value = valueToUpdate;
    }
    if (goal_value !== undefined) {
      updates.goal_value = goal_value;
    }

    console.log('📤 [PUT /habits/:id] Updates a enviar:', updates);

    const habit = await updateHabit(habitId, updates);
    
    if (!habit) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al actualizar hábito", 500);
    }

    console.log('✅ [PUT /habits/:id] Hábito actualizado exitosamente');
    return res.success(habit, "Hábito actualizado exitosamente");
  } catch (err) {
    console.error("Error in PUT /wellness/habits/:id:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// DELETE: Delete Habit
// ============================================================================
router.delete("/habits/:habitId", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { habitId } = req.params;
    const habit = await deleteHabit(habitId, userId);
    
    if (!habit) {
      return res.error(ErrorCode.NOT_FOUND, "Hábito no encontrado", 404);
    }

    return res.success(habit, "Hábito eliminado exitosamente");
  } catch (err) {
    console.error("Error in DELETE /wellness/habits/:id:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// GET: Reminders Only
// ============================================================================
router.get("/reminders", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const reminders = await getReminders(userId);
    return res.success(reminders);
  } catch (err) {
    console.error("Error in GET /wellness/reminders:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Create Reminder
// ============================================================================
router.post("/reminders", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { name, time, frequency, dosage, notes } = req.body || {};
    
    if (!name) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "name es requerido");
    }
    if (!time) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "time es requerido");
    }

    const reminder = await createReminder(
      userId,
      name,
      time,
      frequency,
      dosage,
      notes,
    );
    
    if (!reminder) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al crear recordatorio", 500);
    }

    return res.success(reminder, "Recordatorio creado exitosamente");
  } catch (err) {
    console.error("Error in POST /wellness/reminders:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Mark Reminder Completed
// ============================================================================
router.post("/reminders/:reminderId/complete", optionalAuth, async (req, res) => {
  try {
    const { reminderId } = req.params;

    const reminder = await markReminderCompleted(reminderId);
    
    if (!reminder) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al marcar como completado", 500);
    }

    return res.success(reminder, "Recordatorio completado");
  } catch (err) {
    console.error("Error in POST /wellness/reminders/:id/complete:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// DELETE: Delete Reminder
// ============================================================================
router.delete("/reminders/:id", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { id } = req.params;
    const reminder = await deleteReminder(id, userId);
    
    if (!reminder) {
      return res.error(ErrorCode.NOT_FOUND, "Recordatorio no encontrado", 404);
    }

    return res.success(reminder, "Recordatorio eliminado exitosamente");
  } catch (err) {
    console.error("Error in DELETE /wellness/reminders/:id:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Simulate Time Advance (for testing)
// ============================================================================
router.post("/habits/simulate-advance", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { hours } = req.body;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    if (hours === undefined || hours < 0) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "hours es requerido y debe ser >= 0");
    }

    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.error(ErrorCode.INTERNAL_SERVER_ERROR, "Service client no disponible");
    }

    console.log(`⏰ [Simulate] Avanzando ${hours} horas para userId: ${userId}`);

    // Calcular la nueva fecha de reset
    let newResetDate: Date;
    if (hours === 0) {
      // Actualizar ahora (mismo día, forzar reset)
      newResetDate = new Date();
      newResetDate.setDate(newResetDate.getDate() - 1);
    } else if (hours <= 24) {
      // En 1 hora o menos de 24 horas (mismo día)
      newResetDate = new Date();
      newResetDate.setDate(newResetDate.getDate() - 1);
    } else {
      // Más de 24 horas (días completos)
      const daysToAdvance = Math.floor(hours / 24);
      newResetDate = new Date();
      newResetDate.setDate(newResetDate.getDate() - daysToAdvance);
    }

    const resetDateStr = newResetDate.toISOString().split('T')[0];
    console.log(`📅 [Simulate] Nueva fecha de reset: ${resetDateStr}`);

    // Actualizar last_reset_date de todos los hábitos del usuario
    const { data: habits, error: updateError } = await serviceClient
      .from('habits')
      .update({ last_reset_date: resetDateStr })
      .eq('user_id', userId)
      .select();

    if (updateError) {
      console.error('❌ [Simulate] Error actualizando hábitos:', updateError);
      return res.error(ErrorCode.INTERNAL_SERVER_ERROR, 'Error actualizando hábitos');
    }

    console.log(`✅ [Simulate] ${habits?.length || 0} hábitos actualizados`);

    return res.success({
      message: `Simulación exitosa: avanzado ${hours} horas`,
      habitsUpdated: habits?.length || 0,
      newResetDate: resetDateStr,
      nextAction: 'Actualiza cualquier hábito para activar el reset'
    });
  } catch (err) {
    console.error("❌ [Simulate] Error:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, "Error en simulación");
  }
});

export default router;

// ============================================================================
// WELLNESS GOALS ENDPOINTS
// ============================================================================

// Helper function to evaluate goal improvements
function evaluateGoal(initial: any, final: any) {
  const improvements = [];
  let totalImproved = 0;
  let totalMetrics = 0;
  
  // Comparar cada métrica
  for (const key in initial) {
    if (final[key] !== undefined && final[key] !== null) {
      const initialValue = parseFloat(initial[key]);
      const finalValue = parseFloat(final[key]);
      const change = finalValue - initialValue;
      
      // Determinar si mejoró (depende de la métrica)
      let improved = false;
      if (key === 'weight' || key === 'imc') {
        // Para peso e IMC, menor es mejor (si está por encima del rango normal)
        improved = change < 0;
      } else if (key === 'glucose') {
        // Para glucosa, menor es mejor (si está elevada)
        improved = change < 0 && initialValue > 100;
      } else if (key === 'bloodPressureSystolic' || key === 'bloodPressureDiastolic') {
        // Para presión, menor es mejor (si está elevada)
        improved = change < 0 && initialValue >= 130;
      } else if (key === 'height') {
        // Altura no debería cambiar
        improved = Math.abs(change) < 1;
      } else if (key === 'temperature') {
        // Temperatura debería estar en rango normal (36.5-37.5)
        const inNormalRange = finalValue >= 36.5 && finalValue <= 37.5;
        improved = inNormalRange;
      } else if (key === 'heart_rate') {
        // Frecuencia cardíaca en reposo debería estar entre 60-100
        const inNormalRange = finalValue >= 60 && finalValue <= 100;
        improved = inNormalRange;
      }
      
      improvements.push({
        metric: key,
        initial: initialValue,
        final: finalValue,
        change,
        improved
      });
      
      if (improved) totalImproved++;
      totalMetrics++;
    }
  }
  
  const success_percentage = totalMetrics > 0 ? (totalImproved / totalMetrics) * 100 : 0;
  const overall_success = success_percentage >= 50;
  
  return {
    improvements,
    overall_success,
    success_percentage
  };
}

// GET: Get active goal
router.get("/goals/active", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    // Usar service role client para bypass RLS
    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.error(ErrorCode.INTERNAL_SERVER_ERROR, "Service client no disponible");
    }

    const { data, error } = await serviceClient
      .from("wellness_goals")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();
    
    if (error) {
      console.error("Error getting active goal:", error);
      return res.error(ErrorCode.DATABASE_ERROR, error.message);
    }
    
    return res.success(data);
  } catch (err) {
    console.error("Error in GET /wellness/goals/active:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// POST: Create new goal
router.post("/goals", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { durationDays, startDate, endDate, initialMetrics } = req.body || {};
    
    if (!durationDays) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "durationDays es requerido");
    }
    if (!startDate) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "startDate es requerido");
    }
    if (!endDate) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "endDate es requerido");
    }
    if (!initialMetrics) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "initialMetrics es requerido");
    }

    // Usar service role client para bypass RLS
    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.error(ErrorCode.INTERNAL_SERVER_ERROR, "Service client no disponible");
    }

    // Cancelar meta activa si existe
    await serviceClient
      .from("wellness_goals")
      .update({ status: "cancelled" })
      .eq("user_id", userId)
      .eq("status", "active");
    
    // Crear nueva meta
    const { data, error } = await serviceClient
      .from("wellness_goals")
      .insert({
        user_id: userId,
        start_date: startDate,
        end_date: endDate,
        duration_days: durationDays,
        initial_metrics: initialMetrics,
        status: "active"
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error creating goal:", error);
      return res.error(ErrorCode.DATABASE_ERROR, error.message);
    }
    
    return res.success(data, "Meta creada exitosamente");
  } catch (err) {
    console.error("Error in POST /wellness/goals:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// PATCH: Complete goal and evaluate
router.patch("/goals/:id/complete", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    const { finalMetrics } = req.body || {};
    
    if (!finalMetrics) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "finalMetrics es requerido");
    }

    // Usar service role client para bypass RLS
    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.error(ErrorCode.INTERNAL_SERVER_ERROR, "Service client no disponible");
    }

    // Obtener meta
    const { data: goal, error: goalError } = await serviceClient
      .from("wellness_goals")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .single();
    
    if (goalError || !goal) {
      return res.error(ErrorCode.NOT_FOUND, "Meta no encontrada", 404);
    }
    
    // Evaluar mejoras
    const evaluation = evaluateGoal(goal.initial_metrics, finalMetrics);
    
    // Actualizar meta
    const { data: updatedGoal, error: updateError } = await serviceClient
      .from("wellness_goals")
      .update({
        status: "completed",
        final_metrics: finalMetrics,
        completion_percentage: evaluation.success_percentage,
        completed_at: new Date().toISOString()
      })
      .eq("id", id)
      .select()
      .single();
    
    if (updateError) {
      console.error("Error updating goal:", updateError);
      return res.error(ErrorCode.DATABASE_ERROR, updateError.message);
    }
    
    return res.success({
      goal: updatedGoal,
      initial_metrics: goal.initial_metrics,
      final_metrics: finalMetrics,
      ...evaluation
    }, "Meta completada exitosamente");
  } catch (err) {
    console.error("Error in PATCH /wellness/goals/:id/complete:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// PATCH: Cancel goal
router.patch("/goals/:id/cancel", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    // Usar service role client para bypass RLS
    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.error(ErrorCode.INTERNAL_SERVER_ERROR, "Service client no disponible");
    }

    const { data, error } = await serviceClient
      .from("wellness_goals")
      .update({ status: "cancelled" })
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();
    
    if (error) {
      console.error("Error cancelling goal:", error);
      return res.error(ErrorCode.DATABASE_ERROR, error.message);
    }
    
    if (!data) {
      return res.error(ErrorCode.NOT_FOUND, "Meta no encontrada", 404);
    }
    
    return res.success(data, "Meta cancelada exitosamente");
  } catch (err) {
    console.error("Error in PATCH /wellness/goals/:id/cancel:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// GET: Get all goals (history)
router.get("/goals", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    // Usar service role client para bypass RLS
    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.error(ErrorCode.INTERNAL_SERVER_ERROR, "Service client no disponible");
    }

    const { data, error } = await serviceClient
      .from("wellness_goals")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    
    if (error) {
      console.error("Error getting goals:", error);
      return res.error(ErrorCode.DATABASE_ERROR, error.message);
    }
    
    return res.success(data || []);
  } catch (err) {
    console.error("Error in GET /wellness/goals:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});



// ============================================================================
// GET: Habit History
// ============================================================================
router.get("/habits/history", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const days = parseInt(req.query.days as string) || 30;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const history = await getHabitHistory(userId, days);
    return res.success(history);
  } catch (err) {
    console.error("Error in GET /wellness/habits/history:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// GET: Habit Stats
// ============================================================================
router.get("/habits/stats", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const days = parseInt(req.query.days as string) || 30;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const stats = await getHabitStats(userId, days);
    return res.success(stats);
  } catch (err) {
    console.error("Error in GET /wellness/habits/stats:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// GET: User Settings
// ============================================================================
router.get("/settings", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const settings = await getUserSettings(userId);
    return res.success(settings);
  } catch (err) {
    console.error("Error in GET /wellness/settings:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// PUT: User Settings
// ============================================================================
router.put("/settings", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const settings = req.body;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const updatedSettings = await updateUserSettings(userId, settings);
    return res.success(updatedSettings);
  } catch (err) {
    console.error("Error in PUT /wellness/settings:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});
