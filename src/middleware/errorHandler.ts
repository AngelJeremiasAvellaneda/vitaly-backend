// ============================================================================
// MIDDLEWARE: Manejo de Errores Global
// ============================================================================

import { Request, Response, NextFunction } from 'express';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
  details?: any;
}

/**
 * Middleware global para manejo de errores
 */
export const errorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('Error:', err);

  const statusCode = err.statusCode || 500;
  const errorCode = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.message || 'Ha ocurrido un error interno';

  res.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message: message,
      ...(err.details && { details: err.details })
    }
  });
};

/**
 * Crea un error de API con código y status
 */
export const createError = (
  message: string,
  code: string,
  statusCode: number = 500,
  details?: any
): ApiError => {
  const error = new Error(message) as ApiError;
  error.code = code;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};
