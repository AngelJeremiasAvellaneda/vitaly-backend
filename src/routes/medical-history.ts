// ============================================================================
// ROUTES: Medical History (Historial Médico)
// ============================================================================

import { Router } from 'express';
import { getSupabase } from '../lib/supabase';
import { requireAuth, getUserId } from '../middleware/auth';

const router = Router();

/**
 * GET /api/medical-history
 * Obtener historial médico completo del usuario
 */
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { userId: queryUserId } = req.query;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    // Validar que el usuario solo acceda a su propio historial
    if (queryUserId && queryUserId !== userId) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'No tienes permiso para acceder a este recurso'
        }
      });
    }

    const supabase = getSupabase();

    // Obtener información personal del perfil
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    const { data: user } = await supabase
      .from('users')
      .select('blood_type, height, weight')
      .eq('id', userId)
      .single();

    // Obtener historial médico
    const { data: history } = await supabase
      .from('medical_history')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });

    // Separar por tipo
    const consultations = history?.filter(h => h.type === 'consultation') || [];
    const vaccinations = history?.filter(h => h.type === 'vaccination') || [];
    const labResults = history?.filter(h => h.type === 'lab_result') || [];
    const surgeries = history?.filter(h => h.type === 'surgery') || [];
    const hospitalizations = history?.filter(h => h.type === 'hospitalization') || [];

    return res.json({
      success: true,
      data: {
        userId,
        personalInfo: {
          bloodType: user?.blood_type,
          height: user?.height,
          weight: user?.weight,
          allergies: profile?.allergies || [],
          chronicConditions: profile?.chronic_conditions || [],
          currentMedications: profile?.current_medications || []
        },
        consultations: consultations.map(c => ({
          id: c.id,
          date: c.date,
          doctor: c.doctor,
          specialty: c.specialty,
          diagnosis: c.diagnosis,
          treatment: c.treatment,
          notes: c.notes
        })),
        vaccinations: vaccinations.map(v => ({
          id: v.id,
          name: v.diagnosis, // Nombre de la vacuna
          date: v.date,
          nextDose: v.metadata?.nextDose || null
        })),
        labResults: labResults.map(l => ({
          id: l.id,
          date: l.date,
          type: l.diagnosis,
          fileUrl: l.file_url,
          results: l.metadata?.results || {}
        })),
        surgeries,
        hospitalizations
      }
    });

  } catch (error: any) {
    console.error('Error obteniendo historial médico:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al obtener historial médico'
      }
    });
  }
});

/**
 * PATCH /api/medical-history/:userId/personal-info
 * Actualizar información personal del historial
 */
router.patch('/:userId/personal-info', requireAuth, async (req, res) => {
  try {
    const authUserId = getUserId(req);
    const { userId } = req.params;
    const { bloodType, height, weight, allergies, chronicConditions, currentMedications } = req.body;

    if (!authUserId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    if (authUserId !== userId) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'No tienes permiso para modificar este recurso'
        }
      });
    }

    const supabase = getSupabase();

    // Actualizar información en users
    if (bloodType !== undefined || height !== undefined || weight !== undefined) {
      const userUpdates: any = {};
      if (bloodType !== undefined) userUpdates.blood_type = bloodType;
      if (height !== undefined) userUpdates.height = height;
      if (weight !== undefined) userUpdates.weight = weight;

      await supabase
        .from('users')
        .update(userUpdates)
        .eq('id', userId);
    }

    // Actualizar información en user_profiles
    if (allergies !== undefined || chronicConditions !== undefined || currentMedications !== undefined) {
      const profileUpdates: any = {};
      if (allergies !== undefined) profileUpdates.allergies = allergies;
      if (chronicConditions !== undefined) profileUpdates.chronic_conditions = chronicConditions;
      if (currentMedications !== undefined) profileUpdates.current_medications = currentMedications;

      await supabase
        .from('user_profiles')
        .update(profileUpdates)
        .eq('user_id', userId);
    }

    return res.json({
      success: true,
      data: {
        userId,
        updatedAt: new Date().toISOString()
      }
    });

  } catch (error: any) {
    console.error('Error actualizando información personal:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al actualizar información personal'
      }
    });
  }
});

/**
 * POST /api/medical-history/:userId/consultations
 * Agregar consulta al historial
 */
router.post('/:userId/consultations', requireAuth, async (req, res) => {
  try {
    const authUserId = getUserId(req);
    const { userId } = req.params;
    const { date, doctor, specialty, diagnosis, treatment, notes, relatedAppointmentId } = req.body;

    if (!authUserId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    if (authUserId !== userId) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'No tienes permiso para modificar este recurso'
        }
      });
    }

    if (!date || !doctor || !diagnosis) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Faltan campos requeridos: date, doctor, diagnosis'
        }
      });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('medical_history')
      .insert({
        user_id: userId,
        type: 'consultation',
        date,
        doctor,
        specialty: specialty || null,
        diagnosis,
        treatment: treatment || null,
        notes: notes || null,
        metadata: relatedAppointmentId ? { relatedAppointmentId } : null
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      data
    });

  } catch (error: any) {
    console.error('Error agregando consulta:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al agregar consulta'
      }
    });
  }
});

/**
 * POST /api/medical-history/:userId/vaccinations
 * Agregar vacuna al historial
 */
router.post('/:userId/vaccinations', requireAuth, async (req, res) => {
  try {
    const authUserId = getUserId(req);
    const { userId } = req.params;
    const { name, date, nextDose, notes } = req.body;

    if (!authUserId || authUserId !== userId) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'No autorizado'
        }
      });
    }

    if (!name || !date) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Faltan campos requeridos: name, date'
        }
      });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('medical_history')
      .insert({
        user_id: userId,
        type: 'vaccination',
        date,
        diagnosis: name, // Usamos diagnosis para el nombre de la vacuna
        notes: notes || null,
        metadata: nextDose ? { nextDose } : null
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      data
    });

  } catch (error: any) {
    console.error('Error agregando vacuna:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al agregar vacuna'
      }
    });
  }
});

/**
 * POST /api/medical-history/:userId/lab-results
 * Agregar resultado de laboratorio
 */
router.post('/:userId/lab-results', requireAuth, async (req, res) => {
  try {
    const authUserId = getUserId(req);
    const { userId } = req.params;
    const { type, date, fileUrl, results, notes } = req.body;

    if (!authUserId || authUserId !== userId) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'No autorizado'
        }
      });
    }

    if (!type || !date) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Faltan campos requeridos: type, date'
        }
      });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('medical_history')
      .insert({
        user_id: userId,
        type: 'lab_result',
        date,
        diagnosis: type,
        file_url: fileUrl || null,
        notes: notes || null,
        metadata: results ? { results } : null
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      data
    });

  } catch (error: any) {
    console.error('Error agregando resultado de laboratorio:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al agregar resultado de laboratorio'
      }
    });
  }
});

/**
 * DELETE /api/medical-history/:id
 * Eliminar entrada del historial médico
 */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const authUserId = getUserId(req);
    const { id } = req.params;

    if (!authUserId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    const supabase = getSupabase();

    // Verificar que la entrada pertenece al usuario
    const { data: existing } = await supabase
      .from('medical_history')
      .select('user_id')
      .eq('id', id)
      .single();

    if (!existing || existing.user_id !== authUserId) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Entrada no encontrada'
        }
      });
    }

    // Eliminar
    const { error } = await supabase
      .from('medical_history')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return res.json({
      success: true,
      data: {
        id,
        deletedAt: new Date().toISOString()
      }
    });

  } catch (error: any) {
    console.error('Error eliminando entrada:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al eliminar entrada'
      }
    });
  }
});

export default router;
