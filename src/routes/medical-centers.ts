// ============================================================================
// ROUTES: Medical Centers (Centros Médicos)
// Integración con OpenStreetMap — Overpass API + Nominatim
// 100% gratuito, sin API key requerida
// ============================================================================

import { Router } from 'express';
import axios from 'axios';
import { getSupabase } from '../lib/supabase';

const router = Router();

// User-Agent requerido por la política de uso de Nominatim
const NOMINATIM_HEADERS = {
  'User-Agent': 'Vitaly-HealthApp/2.0 (contacto@vitaly.app)',
  'Accept-Language': 'es',
};

// ============================================================================
// TIPOS
// ============================================================================

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface MedicalCenterResult {
  id: string;
  name: string;
  type: 'hospital' | 'clinic' | 'pharmacy' | 'lab';
  address: string;
  latitude: number;
  longitude: number;
  distance: number;
  phone?: string;
  website?: string;
  isOpen?: boolean;
  services: string[];
}

// ============================================================================
// GET /api/medical-centers/nearby
// Buscar centros médicos cercanos usando Overpass API
// ============================================================================
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lon, latitude, longitude, radius = 5000, type } = req.query;

    const finalLat = lat || latitude;
    const finalLon = lon || longitude;

    if (!finalLat || !finalLon) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Se requieren parámetros lat/latitude y lon/longitude',
        },
      });
    }

    const latNum = parseFloat(finalLat as string);
    const lonNum = parseFloat(finalLon as string);
    const searchRadius = parseInt(radius as string);

    if (isNaN(latNum) || isNaN(lonNum) || isNaN(searchRadius)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Los parámetros deben ser números válidos' },
      });
    }

    if (latNum < -90 || latNum > 90 || lonNum < -180 || lonNum > 180) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Coordenadas fuera de rango válido' },
      });
    }

    if (searchRadius <= 0 || searchRadius > 50000) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'El radio debe estar entre 1 y 50000 metros' },
      });
    }

    // Construir filtros Overpass según tipo solicitado
    const osmFilters = buildOsmFilters(type as string | undefined);

    // Query Overpass QL — busca nodes, ways y relations con los filtros
    const overpassQuery = `
      [out:json][timeout:25];
      (
        ${osmFilters
          .map(
            (f) => `
          node${f}(around:${searchRadius},${latNum},${lonNum});
          way${f}(around:${searchRadius},${latNum},${lonNum});
          relation${f}(around:${searchRadius},${latNum},${lonNum});
        `
          )
          .join('')}
      );
      out center tags;
    `.trim();

    const overpassRes = await axios.post(
      'https://overpass-api.de/api/interpreter',
      `data=${encodeURIComponent(overpassQuery)}`,
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 30000,
      }
    );

    const elements: OverpassElement[] = overpassRes.data.elements || [];

    const centers: MedicalCenterResult[] = elements
      .map((el) => {
        const elLat = el.lat ?? el.center?.lat;
        const elLon = el.lon ?? el.center?.lon;
        if (!elLat || !elLon) return null;

        const tags = el.tags || {};
        const centerType = mapOsmType(tags);
        if (!centerType) return null;

        return {
          id: `osm_${el.type}_${el.id}`,
          name: tags.name || tags['name:es'] || inferName(tags),
          type: centerType,
          address: buildAddress(tags),
          latitude: elLat,
          longitude: elLon,
          distance: calculateDistance(latNum, lonNum, elLat, elLon),
          phone: tags.phone || tags['contact:phone'],
          website: tags.website || tags['contact:website'],
          services: extractServices(tags),
        } as MedicalCenterResult;
      })
      .filter(Boolean) as MedicalCenterResult[];

    // Ordenar por distancia
    centers.sort((a, b) => a.distance - b.distance);

    return res.json({ success: true, data: centers });
  } catch (error: any) {
    console.error('Error Overpass API:', error?.message);

    // Fallback a base de datos Supabase
    const { lat, lon, latitude, longitude, radius = 5000, type } = req.query;
    const finalLat = lat || latitude;
    const finalLon = lon || longitude;

    if (finalLat && finalLon) {
      return getNearbyFromDatabase(
        parseFloat(finalLat as string),
        parseFloat(finalLon as string),
        parseInt(radius as string),
        type as string,
        res
      );
    }

    return res.status(500).json({
      success: false,
      error: { code: 'OVERPASS_ERROR', message: 'Error al buscar centros médicos' },
    });
  }
});

// ============================================================================
// GET /api/medical-centers/search
// Buscar centros por texto usando Nominatim
// ============================================================================
router.get('/search', async (req, res) => {
  try {
    const { q, lat, lon } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Se requiere parámetro de búsqueda q' },
      });
    }

    const params: Record<string, string> = {
      q: `${q} hospital clinic pharmacy`,
      format: 'json',
      addressdetails: '1',
      limit: '20',
      dedupe: '1',
    };

    // Si hay coordenadas, dar prioridad a resultados cercanos
    if (lat && lon) {
      params.viewbox = buildViewbox(
        parseFloat(lat as string),
        parseFloat(lon as string),
        0.2
      );
      params.bounded = '0'; // bounded=0 para no excluir resultados fuera del viewbox
    }

    const nominatimRes = await axios.get('https://nominatim.openstreetmap.org/search', {
      params,
      headers: NOMINATIM_HEADERS,
      timeout: 15000,
    });

    const results = (nominatimRes.data || [])
      .filter((r: any) => isMedicalPlace(r))
      .map((r: any) => ({
        id: `nom_${r.osm_type}_${r.osm_id}`,
        name: r.display_name.split(',')[0],
        type: inferTypeFromNominatim(r),
        address: r.display_name,
        latitude: parseFloat(r.lat),
        longitude: parseFloat(r.lon),
      }));

    return res.json({ success: true, data: { results, total: results.length } });
  } catch (error: any) {
    console.error('Error Nominatim:', error?.message);

    // Fallback a Supabase
    try {
      const supabase = getSupabase();
      const { data, error: dbError } = await supabase
        .from('medical_centers')
        .select('*')
        .ilike('name', `%${req.query.q}%`)
        .limit(20);

      if (dbError) throw dbError;

      return res.json({
        success: true,
        data: { results: data || [], total: data?.length || 0 },
      });
    } catch {
      return res.status(500).json({
        success: false,
        error: { code: 'SEARCH_ERROR', message: 'Error al buscar centros médicos' },
      });
    }
  }
});

// ============================================================================
// GET /api/medical-centers/:id
// Obtener detalles de un centro usando Nominatim lookup
// ============================================================================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // IDs del formato osm_node_12345, osm_way_12345, osm_relation_12345
    const osmMatch = id.match(/^osm_(node|way|relation)_(\d+)$/);

    if (osmMatch) {
      const [, osmType, osmId] = osmMatch;
      const shortType = osmType === 'node' ? 'N' : osmType === 'way' ? 'W' : 'R';

      const nominatimRes = await axios.get('https://nominatim.openstreetmap.org/lookup', {
        params: {
          osm_ids: `${shortType}${osmId}`,
          format: 'json',
          addressdetails: '1',
          extratags: '1',
        },
        headers: NOMINATIM_HEADERS,
        timeout: 15000,
      });

      const results = nominatimRes.data;
      if (results && results.length > 0) {
        const r = results[0];
        const extra = r.extratags || {};

        return res.json({
          success: true,
          data: {
            id,
            name: r.display_name.split(',')[0],
            type: inferTypeFromNominatim(r),
            address: r.display_name,
            latitude: parseFloat(r.lat),
            longitude: parseFloat(r.lon),
            phone: extra.phone || extra['contact:phone'],
            website: extra.website || extra['contact:website'],
            openingHours: extra.opening_hours ? [extra.opening_hours] : undefined,
            services: [],
          },
        });
      }
    }

    // Fallback: buscar en base de datos
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('medical_centers')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Centro médico no encontrado' },
      });
    }

    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error obteniendo detalle:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'Error al obtener centro médico' },
    });
  }
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Construir filtros Overpass según el tipo solicitado
 */
function buildOsmFilters(type?: string): string[] {
  switch (type) {
    case 'hospital':
      return ['[amenity=hospital]', '[amenity=clinic][healthcare=hospital]'];
    case 'clinic':
      return ['[amenity=clinic]', '[amenity=doctors]', '[healthcare=clinic]'];
    case 'pharmacy':
      return ['[amenity=pharmacy]'];
    case 'lab':
      return ['[healthcare=laboratory]', '[amenity=clinic][healthcare=laboratory]'];
    default:
      // Todos los tipos médicos
      return [
        '[amenity=hospital]',
        '[amenity=clinic]',
        '[amenity=doctors]',
        '[amenity=pharmacy]',
        '[healthcare=laboratory]',
        '[amenity=dentist]',
      ];
  }
}

/**
 * Mapear tags de OSM a nuestros tipos
 */
function mapOsmType(tags: Record<string, string>): 'hospital' | 'clinic' | 'pharmacy' | 'lab' | null {
  const amenity = tags.amenity;
  const healthcare = tags.healthcare;

  if (amenity === 'hospital' || healthcare === 'hospital') return 'hospital';
  if (amenity === 'pharmacy') return 'pharmacy';
  if (healthcare === 'laboratory') return 'lab';
  if (
    amenity === 'clinic' ||
    amenity === 'doctors' ||
    amenity === 'dentist' ||
    healthcare === 'clinic' ||
    healthcare === 'doctor'
  )
    return 'clinic';

  return null;
}

/**
 * Inferir nombre si no hay tag name
 */
function inferName(tags: Record<string, string>): string {
  const amenity = tags.amenity;
  const healthcare = tags.healthcare;

  if (amenity === 'hospital') return 'Hospital';
  if (amenity === 'pharmacy') return 'Farmacia';
  if (amenity === 'clinic' || healthcare === 'clinic') return 'Clínica';
  if (amenity === 'doctors') return 'Consultorio Médico';
  if (amenity === 'dentist') return 'Dentista';
  if (healthcare === 'laboratory') return 'Laboratorio';
  return 'Centro de Salud';
}

/**
 * Construir dirección legible desde tags OSM
 */
function buildAddress(tags: Record<string, string>): string {
  const parts: string[] = [];

  if (tags['addr:street']) {
    let street = tags['addr:street'];
    if (tags['addr:housenumber']) street += ` ${tags['addr:housenumber']}`;
    parts.push(street);
  }
  if (tags['addr:city']) parts.push(tags['addr:city']);
  if (tags['addr:state']) parts.push(tags['addr:state']);

  return parts.length > 0 ? parts.join(', ') : 'Dirección no disponible';
}

/**
 * Extraer servicios desde tags OSM
 */
function extractServices(tags: Record<string, string>): string[] {
  const services: string[] = [];
  const amenity = tags.amenity;

  if (amenity === 'hospital') services.push('Emergencias 24/7', 'Hospitalización');
  if (amenity === 'pharmacy') services.push('Medicamentos', 'Farmacia');
  if (amenity === 'clinic' || amenity === 'doctors') services.push('Consulta General');
  if (amenity === 'dentist') services.push('Odontología');
  if (tags.healthcare === 'laboratory') services.push('Análisis Clínicos');
  if (tags.speciality) services.push(tags.speciality);
  if (tags['opening_hours']) services.push(tags['opening_hours']);

  return services;
}

/**
 * Verificar si un resultado de Nominatim es un lugar médico
 */
function isMedicalPlace(r: any): boolean {
  const type = (r.type || '').toLowerCase();
  const cls = (r.class || '').toLowerCase();
  const medical = ['hospital', 'clinic', 'pharmacy', 'doctors', 'dentist', 'laboratory', 'healthcare'];
  return medical.some((m) => type.includes(m) || cls.includes(m));
}

/**
 * Inferir tipo desde resultado de Nominatim
 */
function inferTypeFromNominatim(r: any): 'hospital' | 'clinic' | 'pharmacy' | 'lab' {
  const type = (r.type || '').toLowerCase();
  if (type.includes('hospital')) return 'hospital';
  if (type.includes('pharmacy')) return 'pharmacy';
  if (type.includes('laboratory')) return 'lab';
  return 'clinic';
}

/**
 * Construir viewbox para Nominatim (lat ± delta, lon ± delta)
 */
function buildViewbox(lat: number, lon: number, delta: number): string {
  return `${lon - delta},${lat + delta},${lon + delta},${lat - delta}`;
}

/**
 * Obtener centros desde Supabase (fallback)
 */
async function getNearbyFromDatabase(
  lat: number,
  lon: number,
  radius: number,
  type: string,
  res: any
) {
  try {
    const supabase = getSupabase();
    let query = supabase.from('medical_centers').select('*');
    if (type) query = query.eq('type', type);

    const { data, error } = await query;
    if (error) throw error;

    const centers = (data || [])
      .map((center: any) => ({
        ...center,
        distance: calculateDistance(lat, lon, center.latitude, center.longitude),
      }))
      .filter((c: any) => c.distance <= radius)
      .sort((a: any, b: any) => a.distance - b.distance);

    return res.json({ success: true, data: centers });
  } catch (error) {
    console.error('Error DB fallback:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'DATABASE_ERROR', message: 'Error al obtener centros médicos' },
    });
  }
}

/**
 * Calcular distancia Haversine en metros
 */
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

export default router;
