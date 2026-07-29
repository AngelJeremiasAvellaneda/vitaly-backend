import { Router } from "express";
import {
    createAppointment,
    getAppointments,
    updateAppointmentStatus,
} from "../lib/db";
import {
    getAppointmentById,
    updateAppointment,
    deleteAppointment,
} from "../lib/db-extended";
import { optionalAuth, mapClerkIdToUUID } from "../middleware/auth";
import { ErrorCode } from "../middleware/response";

const router = Router();

// ============================================================================
// GET: List Appointments for User
// ============================================================================
router.get("/", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const status = req.query.status as string;
    const from = req.query.from as string;
    const to = req.query.to as string;

    let appointments = await getAppointments(userId);

    // Filtrar por status si se proporciona
    if (status) {
      appointments = appointments.filter((apt: any) => apt.status === status);
    }

    // Filtrar por rango de fechas si se proporciona
    if (from) {
      appointments = appointments.filter((apt: any) => apt.appointment_date >= from);
    }
    if (to) {
      appointments = appointments.filter((apt: any) => apt.appointment_date <= to);
    }

    return res.success(appointments);
  } catch (err) {
    console.error("Error in GET /appointments:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// GET: Get Upcoming Appointments
// ============================================================================
router.get("/upcoming", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const now = new Date();
    let appointments = await getAppointments(userId);

    console.log('📅 [UPCOMING] Total appointments for user:', appointments.length);
    console.log('📅 [UPCOMING] Current time:', now.toISOString());

    // Filtrar solo futuras y con status scheduled
    appointments = appointments
      .filter((apt: any) => {
        const isScheduled = apt.status === 'scheduled';
        const appointmentDate = new Date(apt.appointment_at);
        const isFuture = appointmentDate >= now;
        console.log(`📅 [FILTER] Appointment ${apt.id}: appointment_at=${apt.appointment_at}, status=${apt.status}, scheduled=${isScheduled}, future=${isFuture}`);
        return isFuture && isScheduled;
      })
      .sort((a: any, b: any) => {
        // Ordenar por appointment_at
        return new Date(a.appointment_at).getTime() - new Date(b.appointment_at).getTime();
      });

    console.log('📅 [UPCOMING] Filtered appointments:', appointments.length);

    return res.success(appointments);
  } catch (err) {
    console.error("Error in GET /appointments/upcoming:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// GET: Get Appointment by ID
// ============================================================================
router.get("/:id", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { id } = req.params;
    const appointment = await getAppointmentById(id, userId);

    if (!appointment) {
      return res.error(ErrorCode.NOT_FOUND, "Cita no encontrada", 404);
    }

    return res.success(appointment);
  } catch (err) {
    console.error("Error in GET /appointments/:id:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Create Appointment
// ============================================================================
router.post("/", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { doctorName, date, time, specialty, location, notes } = req.body || {};

    if (!doctorName) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "doctorName es requerido");
    }
    if (!date) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "date es requerido");
    }

    const appointment = await createAppointment(
      userId,
      doctorName,
      date,
      time,
      specialty,
      location,
      notes,
    );

    if (!appointment) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al crear la cita", 500);
    }

    return res.success(appointment, "Cita creada exitosamente");
  } catch (err) {
    console.error("Error in POST /appointments:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// PATCH: Update Appointment
// ============================================================================
router.patch("/:id", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { id } = req.params;
    const updates = req.body;

    // Validar que la cita existe y pertenece al usuario
    const existing = await getAppointmentById(id, userId);
    if (!existing) {
      return res.error(ErrorCode.NOT_FOUND, "Cita no encontrada", 404);
    }

    const appointment = await updateAppointment(id, userId, updates);

    if (!appointment) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al actualizar la cita", 500);
    }

    return res.success(appointment, "Cita actualizada exitosamente");
  } catch (err) {
    console.error("Error in PATCH /appointments/:id:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// PUT: Update Appointment Status (mantener por compatibilidad)
// ============================================================================
router.put("/:appointmentId/status", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    const { appointmentId } = req.params;
    const { status } = req.body || {};

    if (!status) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "status es requerido");
    }

    // Si hay userId, validar que la cita pertenece al usuario
    if (userId) {
      const existing = await getAppointmentById(appointmentId, userId);
      if (!existing) {
        return res.error(ErrorCode.NOT_FOUND, "Cita no encontrada", 404);
      }
    }

    const appointment = await updateAppointmentStatus(appointmentId, status);
    
    if (!appointment) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al actualizar el estado", 500);
    }

    return res.success(appointment, "Estado actualizado exitosamente");
  } catch (err) {
    console.error("Error in PUT /appointments/:id/status:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// DELETE: Cancel Appointment
// ============================================================================
router.delete("/:id", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { id } = req.params;

    // Validar que la cita existe y pertenece al usuario
    const existing = await getAppointmentById(id, userId);
    if (!existing) {
      return res.error(ErrorCode.NOT_FOUND, "Cita no encontrada", 404);
    }

    const appointment = await deleteAppointment(id, userId);

    if (!appointment) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al cancelar la cita", 500);
    }

    return res.success(appointment, "Cita cancelada exitosamente");
  } catch (err) {
    console.error("Error in DELETE /appointments/:id:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

export default router;
