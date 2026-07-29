// ============================================================================
// MIDDLEWARE: Autenticación con Supabase JWT
// ============================================================================

import { Request, Response, NextFunction } from "express";
import { getServiceRoleClient } from "../lib/supabase";

/**
 * Extrae el userId de múltiples fuentes del request.
 * Prioridad: Authorization Bearer JWT > x-user-id header > query > body
 */
export const getUserId = (req: any): string | null => {
  // 1. Del JWT ya validado
  if (req.userId) return req.userId;

  // 2. Header x-user-id (UUID directo, para llamadas internas)
  const headerUserId = req.headers["x-user-id"] as string;
  if (headerUserId) return headerUserId;

  // 3. Query param
  if (req.query?.userId) return req.query.userId as string;

  // 4. Body
  if (req.body?.userId) return req.body.userId;

  return null;
};

/**
 * Verifica el JWT de Supabase y adjunta el userId al request.
 * Usado en rutas que REQUIEREN autenticación (como el chat IA).
 */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Token de autenticación requerido" },
    });
  }

  const token = authHeader.slice(7);

  const serviceClient = getServiceRoleClient();
  if (!serviceClient) {
    return res.status(500).json({
      success: false,
      error: { code: "SERVICE_UNAVAILABLE", message: "Servicio no disponible" },
    });
  }

  const { data: { user }, error } = await serviceClient.auth.getUser(token);

  if (error || !user) {
    return res.status(401).json({
      success: false,
      error: { code: "INVALID_TOKEN", message: "Token inválido o expirado" },
    });
  }

  (req as any).userId = user.id;
  (req as any).userEmail = user.email;
  next();
};

/**
 * Igual que requireAuth pero no bloquea si no hay token.
 * Adjunta userId si hay token válido, continúa sin él si no.
 */
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.slice(7);
  const serviceClient = getServiceRoleClient();

  if (!serviceClient) return next();

  const { data: { user } } = await serviceClient.auth.getUser(token);

  if (user) {
    (req as any).userId = user.id;
    (req as any).userEmail = user.email;
  }

  next();
};

/**
 * Resuelve el userId desde el header x-user-id o el JWT.
 * El userId de Supabase ya es un UUID válido — no necesita traducción.
 * Mantiene la firma de mapClerkIdToUUID para no romper las rutas existentes.
 */
export const mapClerkIdToUUID = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Intentar obtener userId de múltiples fuentes
  let userId: string | null = (req as any).userId || null;

  if (!userId && req.headers["x-user-id"]) {
    userId = req.headers["x-user-id"] as string;
  }
  if (!userId && req.params?.userId) {
    userId = req.params.userId;
  }
  if (!userId && req.query?.userId) {
    userId = req.query.userId as string;
  }
  if (!userId && req.body?.userId) {
    userId = req.body.userId;
  }

  if (!userId) {
    return res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado — userId requerido" },
    });
  }

  // Supabase ya usa UUIDs nativamente, no necesita traducción
  (req as any).userId = userId;
  next();
};

/**
 * Valida que el userId del token coincide con el de la ruta.
 */
export const validateUserAccess = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const tokenUserId = (req as any).userId;
  const routeUserId = req.params.userId || req.query.userId || req.body.userId;

  if (!tokenUserId) {
    return res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  if (routeUserId && tokenUserId !== routeUserId) {
    return res.status(403).json({
      success: false,
      error: { code: "FORBIDDEN", message: "No tienes permiso para este recurso" },
    });
  }

  next();
};
