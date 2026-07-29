import { Router } from "express";
import { getUserProfile } from "../lib/db";
import { optionalAuth, getUserId } from "../middleware/auth";
import { ErrorCode } from "../middleware/response";
import { getServiceRoleClient } from "../lib/supabase";

const router = Router();

// ============================================================================
// GET /api/auth/me — Perfil del usuario autenticado
// ============================================================================
router.get("/me", optionalAuth, async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.error(ErrorCode.UNAUTHORIZED, "No autenticado", 401);
    }

    const user = await getUserProfile(userId);

    if (!user) {
      return res.error(ErrorCode.NOT_FOUND, "Usuario no encontrado", 404);
    }

    return res.success({
      userId: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      imageUrl: user.avatar_url,
      phone: user.phone,
      dateOfBirth: user.date_of_birth,
      gender: user.gender,
      bloodType: user.blood_type,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    });
  } catch (err) {
    console.error("Error in GET /auth/me:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST /api/auth/sync — Asegura que el usuario existe en nuestra BD
// Llamado al hacer login con Supabase Auth
// ============================================================================
router.post("/sync", optionalAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { email, firstName, lastName, avatarUrl } = req.body || {};

    if (!userId) {
      return res.status(400).json({ error: "userId requerido" });
    }

    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.status(500).json({ error: "Servicio no disponible" });
    }

    // Upsert del usuario — crea si no existe, actualiza si existe
    const { data: user, error } = await serviceClient
      .from("users")
      .upsert(
        {
          id: userId,
          email: email || `${userId}@vitaly.app`,
          first_name: firstName || null,
          last_name: lastName || null,
          avatar_url: avatarUrl || null,
          is_active: true,
          last_login_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      )
      .select()
      .single();

    if (error) {
      console.error("Error syncing user:", error);
      return res.status(500).json({ error: error.message });
    }

    return res.json({ ok: true, user });
  } catch (err) {
    console.error("Error in POST /auth/sync:", err);
    return res.status(500).json({ error: String(err) });
  }
});

export default router;
