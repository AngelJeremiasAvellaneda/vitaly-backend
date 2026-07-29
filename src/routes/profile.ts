import { Router } from "express";
import {
    addHealthHistory,
    getHealthHistory,
    getUserProfile,
    updateUserProfile,
} from "../lib/db";
import { updateUserProfileExtended } from "../lib/db-extended";
import { requireAuth, optionalAuth, mapClerkIdToUUID, validateUserAccess } from "../middleware/auth";
import { ErrorCode } from "../middleware/response";

const router = Router();

// ============================================================================
// GET: User Profile + Health Summary
// ============================================================================
router.get("/:userId", optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "userId es requerido");
    }

    const [profile, history] = await Promise.all([
      getUserProfile(userId),
      getHealthHistory(userId),
    ]);

    if (!profile) {
      return res.error(ErrorCode.NOT_FOUND, "Usuario no encontrado", 404);
    }

    return res.success({
      ...profile,
      health_history: history,
    });
  } catch (err) {
    console.error("Error in GET /profile/:userId:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// PUT: Update User Profile (Extended)
// ============================================================================
router.put("/:userId", requireAuth, validateUserAccess, async (req, res) => {
  try {
    const { userId } = req.params;
    const {
      firstName,
      lastName,
      avatarUrl,
      phone,
      dateOfBirth,
      gender,
      bloodType,
      height,
      weight,
      allergies,
      chronicConditions,
      emergencyContact,
      insurance
    } = req.body || {};

    const updates: any = {};
    
    if (firstName !== undefined) updates.first_name = firstName;
    if (lastName !== undefined) updates.last_name = lastName;
    if (avatarUrl !== undefined) updates.avatar_url = avatarUrl;
    if (phone !== undefined) updates.phone = phone;
    if (dateOfBirth !== undefined) updates.date_of_birth = dateOfBirth;
    if (gender !== undefined) updates.gender = gender;
    if (bloodType !== undefined) updates.blood_type = bloodType;
    if (height !== undefined) updates.height = height;
    if (weight !== undefined) updates.weight = weight;
    if (allergies !== undefined) updates.allergies = allergies;
    if (chronicConditions !== undefined) updates.chronic_conditions = chronicConditions;
    if (emergencyContact !== undefined) updates.emergency_contact = emergencyContact;
    if (insurance !== undefined) updates.insurance = insurance;

    const profile = await updateUserProfileExtended(userId, updates);

    if (!profile) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al actualizar perfil", 500);
    }

    return res.success(profile, "Perfil actualizado exitosamente");
  } catch (err) {
    console.error(err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// GET: Health History
// ============================================================================
router.get("/:userId/health-history", requireAuth, validateUserAccess, async (req, res) => {
  try {
    const { userId } = req.params;
    const history = await getHealthHistory(userId);
    return res.success(history);
  } catch (err) {
    console.error(err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Add Health Condition to History
// ============================================================================
router.post("/:userId/health-history", requireAuth, validateUserAccess, async (req, res) => {
  try {
    const { userId } = req.params;
    const { condition, diagnosisDate, status, notes } = req.body || {};

    if (!condition) {
      return res.error(ErrorCode.MISSING_REQUIRED_FIELD, "condition es requerido");
    }

    const history = await addHealthHistory(
      userId,
      condition,
      diagnosisDate,
      notes
    );

    if (!history) {
      return res.error(ErrorCode.DATABASE_ERROR, "Error al agregar historial", 500);
    }

    return res.success(history, "Historial agregado exitosamente");
  } catch (err) {
    console.error(err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

// ============================================================================
// POST: Upload Profile Photo
// ============================================================================
router.post("/:userId/photo", requireAuth, validateUserAccess, async (req, res) => {
  try {
    const { userId } = req.params;
    const { photoUrl, photoBase64 } = req.body || {};

    if (!photoUrl && !photoBase64) {
      return res.error(
        ErrorCode.MISSING_REQUIRED_FIELD, 
        "photoUrl o photoBase64 es requerido"
      );
    }

    // Si se proporciona una URL directa (Supabase Storage, Cloudinary, etc.)
    if (photoUrl) {
      const profile = await updateUserProfileExtended(userId, {
        avatar_url: photoUrl
      });

      if (!profile) {
        return res.error(ErrorCode.DATABASE_ERROR, "Error al actualizar foto", 500);
      }

      return res.success({
        photoUrl: profile.avatar_url,
        updatedAt: profile.updated_at
      }, "Foto de perfil actualizada exitosamente");
    }

    // Si se proporciona base64, por ahora solo guardamos la referencia
    // En producción, aquí subirías a S3/Cloudinary/etc
    if (photoBase64) {
      // TODO: Implementar upload a storage (S3, Cloudinary, Supabase Storage, etc)
      // Por ahora, retornamos error indicando que no está implementado
      return res.error(
        ErrorCode.SERVICE_UNAVAILABLE,
        "Upload de imágenes base64 no implementado. Usa photoUrl con una URL externa o implementa storage.",
        501
      );
    }

    return res.error(ErrorCode.VALIDATION_ERROR, "Datos inválidos");
  } catch (err) {
    console.error("Error in POST /profile/:userId/photo:", err);
    return res.error(ErrorCode.INTERNAL_SERVER_ERROR, String(err), 500);
  }
});

export default router;
