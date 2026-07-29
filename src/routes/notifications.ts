// ============================================================================
// NOTIFICATIONS ROUTES
// Gestión de notificaciones del usuario
// ============================================================================

import { Router } from "express";
import {
  createNotification,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../lib/db-extended";
import { optionalAuth, getUserId } from "../middleware/auth";
import { ErrorCode } from "../middleware/response";

const router = Router();

// ============================================================================
// GET: Obtener Notificaciones del Usuario
// ============================================================================
router.get("/", optionalAuth, async (req, res) => {
  try {
    let userId = getUserId(req);
    if (!userId) {
      userId = req.query.userId as string;
    }

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const unreadOnly = req.query.unreadOnly === "true";
    const notifications = await getNotifications(userId, unreadOnly);
    
    const unreadCount = notifications.filter((n: any) => !n.read).length;

    return res.success({
      notifications,
      unreadCount,
      total: notifications.length,
    });
  } catch (err) {
    console.error("Error in GET /notifications:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Crear Notificación (para testing/admin)
// ============================================================================
router.post("/", optionalAuth, async (req, res) => {
  try {
    let userId = getUserId(req);
    if (!userId) {
      userId = req.body.userId;
    }

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { type, title, message, body, data } = req.body || {};

    if (!type) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "type es requerido");
    }
    if (!title) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "title es requerido");
    }
    
    // Aceptar tanto 'message' como 'body'
    const notificationBody = body || message;
    if (!notificationBody) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "message o body es requerido");
    }

    const notification = await createNotification(
      userId,
      type,
      title,
      notificationBody, // Usar el valor correcto
      data
    );

    if (!notification) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al crear notificación", 500);
    }

    return res.success(notification, "Notificación creada exitosamente");
  } catch (err) {
    console.error("Error in POST /notifications:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// PATCH: Marcar Notificación como Leída
// ============================================================================
router.patch("/:id/read", optionalAuth, async (req, res) => {
  try {
    let userId = getUserId(req);
    if (!userId) {
      userId = req.body.userId || req.query.userId as string;
    }

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { id } = req.params;
    const notification = await markNotificationAsRead(id, userId);

    if (!notification) {
      return res.error(ErrorCode.NOT_FOUND, "Notificación no encontrada", 404);
    }

    return res.success(notification, "Notificación marcada como leída");
  } catch (err) {
    console.error("Error in PATCH /notifications/:id/read:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Marcar Todas las Notificaciones como Leídas
// ============================================================================
router.post("/read-all", optionalAuth, async (req, res) => {
  try {
    let userId = getUserId(req);
    if (!userId) {
      userId = req.body.userId || req.query.userId as string;
    }

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const notifications = await markAllNotificationsAsRead(userId);

    if (!notifications) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al marcar notificaciones", 500);
    }

    return res.success(
      { count: notifications.length },
      "Todas las notificaciones marcadas como leídas"
    );
  } catch (err) {
    console.error("Error in POST /notifications/read-all:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// DELETE: Eliminar Notificación
// ============================================================================
router.delete("/:id", optionalAuth, async (req, res) => {
  try {
    let userId = getUserId(req);
    if (!userId) {
      userId = req.query.userId as string;
    }

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { id } = req.params;
    const notification = await deleteNotification(id, userId);

    if (!notification) {
      return res.error(ErrorCode.NOT_FOUND, "Notificación no encontrada", 404);
    }

    return res.success(notification, "Notificación eliminada exitosamente");
  } catch (err) {
    console.error("Error in DELETE /notifications/:id:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Programar Notificación (para recordatorios)
// ============================================================================
router.post("/schedule", optionalAuth, async (req, res) => {
  try {
    let userId = getUserId(req);
    if (!userId) {
      userId = req.body.userId;
    }

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const { type, scheduledFor, data } = req.body || {};

    if (!type) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "type es requerido");
    }
    if (!scheduledFor) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "scheduledFor es requerido");
    }

    // Crear notificación programada
    let title = "";
    let message = "";

    switch (type) {
      case "appointment_reminder":
        title = "Recordatorio de cita";
        message = data?.body || "Tienes una cita médica próximamente";
        break;
      case "medication_reminder":
        title = "Recordatorio de medicamento";
        message = data?.body || "Es hora de tomar tu medicamento";
        break;
      default:
        title = "Recordatorio";
        message = data?.body || "Tienes un recordatorio pendiente";
    }

    const notification = await createNotification(
      userId,
      type,
      title,
      message,
      { ...data, scheduledFor }
    );

    if (!notification) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al programar notificación", 500);
    }

    return res.success(notification, "Notificación programada exitosamente");
  } catch (err) {
    console.error("Error in POST /notifications/schedule:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

export default router;
