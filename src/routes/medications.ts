// ============================================================================
// ROUTES: Medications (Medicamentos)
// ============================================================================

import { Router } from 'express';
import { getSupabase, getServiceRoleClient } from '../lib/supabase';
import { optionalAuth, mapClerkIdToUUID } from '../middleware/auth';

const router = Router();

/**
 * GET /api/medications
 * Obtener medicamentos del usuario
 */
router.get('/', optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    const { active } = req.query;
    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: 'Service client no disponible'
        }
      });
    }
    
    let query = serviceClient
      .from('medications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (active !== undefined) {
      query = query.eq('active', active === 'true');
    }

    const { data, error } = await query;

    if (error) throw error;

    return res.json({
      success: true,
      data: data || []
    });

  } catch (error: any) {
    console.error('Error obteniendo medicamentos:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al obtener medicamentos'
      }
    });
  }
});

/**
 * POST /api/medications
 * Agregar nuevo medicamento
 */
router.post('/', optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const {
      name,
      dosage,
      frequency,
      schedule,
      startDate,
      endDate,
      notes,
      prescribedBy,
      reminders,
      stock
    } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    if (!name || !dosage || !frequency || !startDate) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Faltan campos requeridos: name, dosage, frequency, startDate'
        }
      });
    }

    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: 'Service client no disponible'
        }
      });
    }
    
    const { data, error } = await serviceClient
      .from('medications')
      .insert({
        user_id: userId,
        name,
        dosage,
        frequency,
        schedule: schedule || [],
        start_date: startDate,
        end_date: endDate || null,
        notes: notes || null,
        prescribed_by: prescribedBy || null,
        active: true,
        reminders: reminders !== false,
        stock: stock || null
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      data
    });

  } catch (error: any) {
    console.error('Error creando medicamento:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al crear medicamento'
      }
    });
  }
});

/**
 * PATCH /api/medications/:id
 * Actualizar medicamento
 */
router.patch('/:id', optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    const updates = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: 'Service client no disponible'
        }
      });
    }
    
    // Verificar que el medicamento pertenece al usuario
    const { data: existing } = await serviceClient
      .from('medications')
      .select('user_id')
      .eq('id', id)
      .single();

    if (!existing || existing.user_id !== userId) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Medicamento no encontrado'
        }
      });
    }

    // Actualizar
    const { data, error } = await serviceClient
      .from('medications')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return res.json({
      success: true,
      data
    });

  } catch (error: any) {
    console.error('Error actualizando medicamento:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al actualizar medicamento'
      }
    });
  }
});

/**
 * POST /api/medications/:id/log
 * Registrar toma de medicamento
 */
router.post('/:id/log', optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    const { takenAt, skipped, notes } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: 'Service client no disponible'
        }
      });
    }

    // Verificar que el medicamento existe y pertenece al usuario
    const { data: medication } = await serviceClient
      .from('medications')
      .select('user_id')
      .eq('id', id)
      .single();

    if (!medication || medication.user_id !== userId) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Medicamento no encontrado'
        }
      });
    }

    // Registrar toma
    const { data, error } = await serviceClient
      .from('medication_logs')
      .insert({
        medication_id: id,
        user_id: userId,
        taken_at: takenAt || new Date().toISOString(),
        skipped: skipped || false,
        notes: notes || null
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      data
    });

  } catch (error: any) {
    console.error('Error registrando toma:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al registrar toma'
      }
    });
  }
});

/**
 * PATCH /api/medications/:id/stock
 * Actualizar stock de medicamento
 */
router.patch('/:id/stock', optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    const { stock, operation } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    if (stock === undefined) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Se requiere el campo stock'
        }
      });
    }

    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: 'Service client no disponible'
        }
      });
    }

    // Verificar que el medicamento pertenece al usuario
    const { data: existing } = await serviceClient
      .from('medications')
      .select('user_id, stock')
      .eq('id', id)
      .single();

    if (!existing || existing.user_id !== userId) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Medicamento no encontrado'
        }
      });
    }

    // Calcular nuevo stock
    let newStock = stock;
    if (operation === 'add') {
      newStock = (existing.stock || 0) + stock;
    } else if (operation === 'subtract') {
      newStock = Math.max(0, (existing.stock || 0) - stock);
    }

    // Actualizar
    const { data, error } = await serviceClient
      .from('medications')
      .update({ stock: newStock })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return res.json({
      success: true,
      data
    });

  } catch (error: any) {
    console.error('Error actualizando stock:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al actualizar stock'
      }
    });
  }
});

/**
 * DELETE /api/medications/:id
 * Eliminar medicamento (marcar como inactivo)
 */
router.delete('/:id', optionalAuth, mapClerkIdToUUID, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    const serviceClient = getServiceRoleClient();
    if (!serviceClient) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: 'Service client no disponible'
        }
      });
    }

    // Verificar que el medicamento pertenece al usuario
    const { data: existing } = await serviceClient
      .from('medications')
      .select('user_id')
      .eq('id', id)
      .single();

    if (!existing || existing.user_id !== userId) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Medicamento no encontrado'
        }
      });
    }

    // Marcar como inactivo en lugar de eliminar
    const { data, error } = await serviceClient
      .from('medications')
      .update({ active: false })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return res.json({
      success: true,
      data
    });

  } catch (error: any) {
    console.error('Error eliminando medicamento:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al eliminar medicamento'
      }
    });
  }
});

export default router;
