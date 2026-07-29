/**
 * 📏 Validación de Métricas de Salud
 * 
 * Validación a nivel aplicación ANTES de enviar a BD.
 * La BD también valida mediante CHECK constraints.
 */

import { Request, Response } from "express";

// ============================================================================
// TIPOS Y CONSTANTES
// ============================================================================

export enum MetricType {
  BLOOD_PRESSURE = "blood_pressure",
  HEART_RATE = "heart_rate",
  TEMPERATURE = "temperature",
  WEIGHT = "weight",
  SLEEP = "sleep",
  WATER_INTAKE = "water_intake",
  EXERCISE = "exercise",
  MOOD = "mood",
}

export enum MetricUnit {
  MMHG = "mmhg",
  BPM = "bpm",
  CELSIUS = "celsius",
  KG = "kg",
  HOURS = "hours",
  ML = "ml",
  MINUTES = "minutes",
  SCORE = "score",
}

export enum Category {
  VITAL = "vital",
  LIFESTYLE = "lifestyle",
  MENTAL = "mental",
  MEDICATION = "medication",
}

// Configuración de validación por métrica
interface MetricConfig {
  unit: MetricUnit;
  minValue: number;
  maxValue: number;
  category: Category;
  description: string;
  requiresSecondaryValue?: boolean;
  secondaryUnit?: MetricUnit;
  secondaryMin?: number;
  secondaryMax?: number;
}

const METRIC_VALIDATION: Record<MetricType, MetricConfig> = {
  [MetricType.BLOOD_PRESSURE]: {
    unit: MetricUnit.MMHG,
    minValue: 70,
    maxValue: 230,
    category: Category.VITAL,
    description: "Presión arterial sistólica",
    requiresSecondaryValue: true,
    secondaryUnit: MetricUnit.MMHG,
    secondaryMin: 40,
    secondaryMax: 150,
  },
  [MetricType.HEART_RATE]: {
    unit: MetricUnit.BPM,
    minValue: 30,
    maxValue: 200,
    category: Category.VITAL,
    description: "Frecuencia cardíaca",
  },
  [MetricType.TEMPERATURE]: {
    unit: MetricUnit.CELSIUS,
    minValue: 35,
    maxValue: 42,
    category: Category.VITAL,
    description: "Temperatura corporal",
  },
  [MetricType.WEIGHT]: {
    unit: MetricUnit.KG,
    minValue: 30,
    maxValue: 250,
    category: Category.VITAL,
    description: "Peso corporal",
  },
  [MetricType.SLEEP]: {
    unit: MetricUnit.HOURS,
    minValue: 0,
    maxValue: 12,
    category: Category.LIFESTYLE,
    description: "Horas de sueño",
  },
  [MetricType.WATER_INTAKE]: {
    unit: MetricUnit.ML,
    minValue: 0,
    maxValue: 5000,
    category: Category.LIFESTYLE,
    description: "Ingesta de agua",
  },
  [MetricType.EXERCISE]: {
    unit: MetricUnit.MINUTES,
    minValue: 0,
    maxValue: 480,
    category: Category.LIFESTYLE,
    description: "Duración del ejercicio",
  },
  [MetricType.MOOD]: {
    unit: MetricUnit.SCORE,
    minValue: 1,
    maxValue: 10,
    category: Category.MENTAL,
    description: "Estado de ánimo (1-10)",
  },
};

// ============================================================================
// VALIDADORES
// ============================================================================

/**
 * Valida si una métrica existe y es válida
 */
export function validarTipoMetrica(metricType: string): MetricType {
  if (!Object.values(MetricType).includes(metricType as MetricType)) {
    throw new Error(`Tipo de métrica inválido: ${metricType}`);
  }
  return metricType as MetricType;
}

/**
 * Valida rango de valor principal
 */
export function validarValorPrincipal(
  metricType: MetricType,
  value: number
): boolean {
  const config = METRIC_VALIDATION[metricType];
  if (!config) throw new Error(`Métrica no configurada: ${metricType}`);

  const { minValue, maxValue, description } = config;

  if (value < minValue || value > maxValue) {
    throw new Error(
      `${description}: valor ${value} fuera de rango (${minValue}-${maxValue})`
    );
  }

  return true;
}

/**
 * Valida rango de valor secundario (p.ej., diastólica en BP)
 */
export function validarValorSecundario(
  metricType: MetricType,
  value: number | null | undefined
): boolean {
  const config = METRIC_VALIDATION[metricType];

  if (!config.requiresSecondaryValue) {
    if (value !== null && value !== undefined) {
      throw new Error(
        `${metricType} no debe tener valor secundario`
      );
    }
    return true;
  }

  if (value === null || value === undefined) {
    throw new Error(
      `${metricType} requiere valor secundario`
    );
  }

  const { secondaryMin, secondaryMax } = config;
  if (secondaryMin && secondaryMax && (value < secondaryMin || value > secondaryMax)) {
    throw new Error(
      `Valor secundario fuera de rango (${secondaryMin}-${secondaryMax})`
    );
  }

  return true;
}

/**
 * Valida unidad de medida
 */
export function validarUnidad(metricType: MetricType, unit: string): MetricUnit {
  const config = METRIC_VALIDATION[metricType];
  if (unit !== config.unit) {
    throw new Error(
      `Unidad incorrecta para ${metricType}: esperado '${config.unit}', recibido '${unit}'`
    );
  }
  return unit as MetricUnit;
}

/**
 * Valida fecha de log (no puede ser futura)
 */
export function validarFechaLog(logDate: string): Date {
  const date = new Date(logDate);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  if (date > hoy) {
    throw new Error("No puedes registrar métricas en el futuro");
  }

  return date;
}

/**
 * Valida toda una métrica de salud
 */
export function validarHealthLog(payload: any) {
  // Validar userId
  if (!payload.userId || typeof payload.userId !== "string") {
    throw new Error("userId requerido");
  }

  // Validar metricType
  const metricType = validarTipoMetrica(payload.metricType);

  // Validar valor principal
  if (typeof payload.valuePrimary !== "number") {
    throw new Error("valuePrimary debe ser número");
  }
  validarValorPrincipal(metricType, payload.valuePrimary);

  // Validar valor secundario
  validarValorSecundario(metricType, payload.valueSecondary);

  // Validar unidad
  const unit = validarUnidad(metricType, payload.unit);

  // Validar fecha
  const logDate = validarFechaLog(
    payload.logDate || new Date().toISOString().split("T")[0]
  );

  // Validar notas (opcional, max 500 chars)
  if (payload.notes && typeof payload.notes === "string" && payload.notes.length > 500) {
    throw new Error("Notas no pueden exceder 500 caracteres");
  }

  return {
    userId: payload.userId,
    metricType,
    valuePrimary: payload.valuePrimary,
    valueSecondary: payload.valueSecondary || null,
    unit,
    logDate: logDate.toISOString().split("T")[0],
    notes: payload.notes || null,
    tags: Array.isArray(payload.tags) ? payload.tags.slice(0, 10) : [],
    source: payload.source || "manual",
  };
}

// ============================================================================
// VALIDACIÓN DE SÍNTOMAS
// ============================================================================

export function validarSintoma(payload: any) {
  if (!payload.userId || typeof payload.userId !== "string") {
    throw new Error("userId requerido");
  }

  if (!payload.symptomName || typeof payload.symptomName !== "string") {
    throw new Error("symptomName requerido");
  }

  if (!payload.description || typeof payload.description !== "string") {
    throw new Error("description requerido");
  }

  if (
    typeof payload.severityLevel !== "number" ||
    payload.severityLevel < 1 ||
    payload.severityLevel > 10
  ) {
    throw new Error("severityLevel debe estar entre 1 y 10");
  }

  const onsetDate = validarFechaLog(payload.onsetDate || new Date().toISOString().split("T")[0]);

  if (payload.resolutionDate) {
    const resolutionDate = new Date(payload.resolutionDate);
    if (resolutionDate < onsetDate) {
      throw new Error("Fecha de resolución no puede ser anterior a onset");
    }
  }

  return {
    userId: payload.userId,
    symptomName: payload.symptomName.toLowerCase(),
    category: payload.category || "physical",
    severityLevel: payload.severityLevel,
    onsetDate: onsetDate.toISOString().split("T")[0],
    description: payload.description,
    triggers: Array.isArray(payload.triggers) ? payload.triggers : [],
    relievingFactors: Array.isArray(payload.relievingFactors) ? payload.relievingFactors : [],
    resolutionDate: payload.resolutionDate || null,
  };
}

// ============================================================================
// MIDDLEWARE DE VALIDACIÓN
// ============================================================================

/**
 * Middleware que captura errores de validación y devuelve respuesta estructurada
 */
export function validationErrorHandler(
  err: any,
  req: Request,
  res: Response,
  next: any
) {
  if (err instanceof Error && err.message.includes("validar") || err.message.includes("requerido")) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      message: err.message,
      code: 400,
    });
  }
  next(err);
}

/**
 * Obtiene configuración de una métrica
 */
export function obtenerConfigMetrica(metricType: MetricType): MetricConfig {
  const config = METRIC_VALIDATION[metricType];
  if (!config) throw new Error(`Métrica no configurada: ${metricType}`);
  return config;
}

/**
 * Lista todas las métricas válidas
 */
export function listarMetricasValidas() {
  return Object.entries(METRIC_VALIDATION).map(([type, config]) => ({
    type,
    unit: config.unit,
    rango: { min: config.minValue, max: config.maxValue },
    categoria: config.category,
    descripcion: config.description,
  }));
}

// ============================================================================
// VALIDADORES DE PARÁMETROS DE QUERY
// ============================================================================

/**
 * Valida coordenadas geográficas
 */
export function validarCoordenadas(lat: any, lon: any): { latitude: number; longitude: number } {
  const latitude = parseFloat(lat);
  const longitude = parseFloat(lon);

  if (isNaN(latitude) || isNaN(longitude)) {
    throw new Error('Las coordenadas deben ser números válidos');
  }

  if (latitude < -90 || latitude > 90) {
    throw new Error('La latitud debe estar entre -90 y 90');
  }

  if (longitude < -180 || longitude > 180) {
    throw new Error('La longitud debe estar entre -180 y 180');
  }

  return { latitude, longitude };
}

/**
 * Valida radio de búsqueda
 */
export function validarRadio(radius: any, maxRadius: number = 50000): number {
  const radiusNum = parseInt(radius);

  if (isNaN(radiusNum)) {
    throw new Error('El radio debe ser un número válido');
  }

  if (radiusNum <= 0) {
    throw new Error('El radio debe ser mayor a 0');
  }

  if (radiusNum > maxRadius) {
    throw new Error(`El radio no puede exceder ${maxRadius} metros`);
  }

  return radiusNum;
}

/**
 * Valida userId (Clerk ID o UUID)
 */
export function validarUserId(userId: any): string {
  if (!userId || typeof userId !== 'string') {
    throw new Error('userId es requerido y debe ser un string');
  }

  // Validar formato Clerk (user_xxx) o UUID
  const isClerkId = /^user_[a-zA-Z0-9]+$/.test(userId);
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);

  if (!isClerkId && !isUUID) {
    throw new Error('userId debe ser un Clerk ID (user_xxx) o UUID válido');
  }

  return userId;
}

/**
 * Valida fecha en formato ISO
 */
export function validarFechaISO(fecha: any, allowFuture: boolean = false): string {
  if (!fecha || typeof fecha !== 'string') {
    throw new Error('La fecha es requerida y debe ser un string');
  }

  const date = new Date(fecha);
  
  if (isNaN(date.getTime())) {
    throw new Error('Formato de fecha inválido. Use formato ISO (YYYY-MM-DD)');
  }

  if (!allowFuture && date > new Date()) {
    throw new Error('La fecha no puede ser futura');
  }

  return fecha;
}

/**
 * Valida paginación
 */
export function validarPaginacion(page: any, limit: any): { page: number; limit: number } {
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 10;

  if (pageNum < 1) {
    throw new Error('La página debe ser mayor o igual a 1');
  }

  if (limitNum < 1 || limitNum > 100) {
    throw new Error('El límite debe estar entre 1 y 100');
  }

  return { page: pageNum, limit: limitNum };
}
