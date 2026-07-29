// ============================================================================
// MIDDLEWARE: Respuestas Estandarizadas
// ============================================================================

import { Request, Response, NextFunction } from 'express';

/**
 * Middleware para estandarizar el formato de respuestas de la API
 * Todas las respuestas seguirán el formato:
 * - Éxito: { success: true, data: {...} }
 * - Error: { success: false, error: { code: "...", message: "..." } }
 */
export const standardResponse = (req: Request, res: Response, next: NextFunction) => {
  // Método para respuestas exitosas
  res.success = function(data: any, message?: string) {
    const response: any = {
      success: true,
      data
    };
    
    if (message) {
      response.message = message;
    }
    
    return this.json(response);
  };

  // Método para respuestas de error
  res.error = function(code: string, message: string, statusCode: number = 400) {
    return this.status(statusCode).json({
      success: false,
      error: {
        code,
        message
      }
    });
  };

  next();
};

// Extender tipos de Express para incluir los nuevos métodos
declare global {
  namespace Express {
    interface Response {
      success(data: any, message?: string): Response;
      error(code: string, message: string, statusCode?: number): Response;
    }
  }
}

/**
 * Códigos de error estandarizados
 */
export enum ErrorCode {
  // Autenticación
  UNAUTHORIZED = 'UNAUTHORIZED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  
  // Validación
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',
  INVALID_DATE_FORMAT = 'INVALID_DATE_FORMAT',
  
  // Recursos
  NOT_FOUND = 'NOT_FOUND',
  ALREADY_EXISTS = 'ALREADY_EXISTS',
  
  // Permisos
  FORBIDDEN = 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  
  // Servicios Externos
  OPENAI_ERROR = 'OPENAI_ERROR',
  GOOGLE_PLACES_ERROR = 'GOOGLE_PLACES_ERROR',
  
  // Servidor
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE'
}
