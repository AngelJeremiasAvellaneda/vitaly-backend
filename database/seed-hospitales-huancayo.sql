-- ============================================================================
-- SEED: Hospitales y Centros Médicos de Huancayo - El Tambo
-- ============================================================================

-- Limpiar datos existentes de Huancayo (área aproximada)
-- Usando coordenadas geográficas para identificar la zona de Huancayo
DELETE FROM medical_centers 
WHERE latitude BETWEEN -12.10 AND -12.00 
  AND longitude BETWEEN -75.25 AND -75.20;

-- ============================================================================
-- INSERTAR CENTROS MÉDICOS
-- ============================================================================

-- Hospitales Principales
INSERT INTO medical_centers (name, type, address, latitude, longitude, location, phone, rating, services, specialties, emergency_available) VALUES
('Hospital Regional Daniel Alcides Carrión', 'hospital', 'Av. Daniel Alcides Carrión 1350, El Tambo, Huancayo', -12.0464, -75.2137, ST_SetSRID(ST_MakePoint(-75.2137, -12.0464), 4326)::geography, '064-247761', 4.2, ARRAY['Emergencia 24h', 'Hospitalización', 'Cirugía', 'UCI', 'Laboratorio'], ARRAY['Medicina General', 'Cirugía', 'Pediatría', 'Ginecología', 'Traumatología'], true),
('Hospital El Carmen', 'hospital', 'Calle Real 1220, Huancayo', -12.0650, -75.2090, ST_SetSRID(ST_MakePoint(-75.2090, -12.0650), 4326)::geography, '064-223344', 4.0, ARRAY['Emergencia 24h', 'Hospitalización', 'Cirugía', 'Laboratorio'], ARRAY['Medicina General', 'Cirugía', 'Pediatría', 'Traumatología'], true),
('Hospital Ramiro Prialé Prialé - EsSalud', 'hospital', 'Av. Ramiro Prialé 1390, El Tambo, Huancayo', -12.0520, -75.2180, ST_SetSRID(ST_MakePoint(-75.2180, -12.0520), 4326)::geography, '064-247000', 4.3, ARRAY['Emergencia 24h', 'Hospitalización', 'UCI', 'Hemodiálisis'], ARRAY['Medicina General', 'Cardiología', 'Nefrología'], true),

-- Clínicas Privadas
('Clínica Ortega', 'clinic', 'Av. Giráldez 267, Huancayo', -12.0680, -75.2100, ST_SetSRID(ST_MakePoint(-75.2100, -12.0680), 4326)::geography, '064-223030', 4.5, ARRAY['Emergencia', 'Hospitalización', 'Cirugía', 'Laboratorio'], ARRAY['Medicina General', 'Cirugía', 'Cardiología'], true),
('Clínica San Miguel', 'clinic', 'Calle Ancash 179, Huancayo', -12.0670, -75.2095, ST_SetSRID(ST_MakePoint(-75.2095, -12.0670), 4326)::geography, '064-214545', 4.4, ARRAY['Emergencia', 'Hospitalización', 'Cirugía', 'Tomografía'], ARRAY['Medicina General', 'Traumatología', 'Urología'], true),
('Clínica Madre Niño', 'clinic', 'Av. Ferrocarril 1145, El Tambo, Huancayo', -12.0500, -75.2150, ST_SetSRID(ST_MakePoint(-75.2150, -12.0500), 4326)::geography, '064-247070', 4.6, ARRAY['Emergencia Pediátrica', 'Neonatología', 'Cirugía Pediátrica'], ARRAY['Pediatría', 'Neonatología', 'Ginecología'], true),
('Clínica Medilaser', 'clinic', 'Av. Huancavelica 247, El Tambo, Huancayo', -12.0480, -75.2160, ST_SetSRID(ST_MakePoint(-75.2160, -12.0480), 4326)::geography, '064-247200', 4.3, ARRAY['Consulta Externa', 'Cirugía Ambulatoria', 'Laboratorio'], ARRAY['Dermatología', 'Oftalmología', 'Cirugía Estética'], false),

-- Centros de Salud
('Centro de Salud El Tambo', 'clinic', 'Jr. Amazonas 456, El Tambo, Huancayo', -12.0490, -75.2140, ST_SetSRID(ST_MakePoint(-75.2140, -12.0490), 4326)::geography, '064-247100', 3.8, ARRAY['Consulta Externa', 'Emergencia', 'Laboratorio', 'Vacunación'], ARRAY['Medicina General', 'Pediatría', 'Odontología'], true),
('Centro de Salud La Libertad', 'clinic', 'Av. La Libertad 890, El Tambo, Huancayo', -12.0510, -75.2170, ST_SetSRID(ST_MakePoint(-75.2170, -12.0510), 4326)::geography, '064-247150', 3.7, ARRAY['Consulta Externa', 'Emergencia', 'Laboratorio'], ARRAY['Medicina General', 'Pediatría'], true),
('Centro de Salud Justicia Paz y Vida', 'clinic', 'Jr. Junín 234, El Tambo, Huancayo', -12.0470, -75.2130, ST_SetSRID(ST_MakePoint(-75.2130, -12.0470), 4326)::geography, '064-247180', 3.9, ARRAY['Consulta Externa', 'Laboratorio', 'Psicología'], ARRAY['Medicina General', 'Psicología', 'Nutrición'], false),

-- Laboratorios Clínicos
('Laboratorio Clínico ROE', 'lab', 'Av. Giráldez 345, Huancayo', -12.0675, -75.2098, ST_SetSRID(ST_MakePoint(-75.2098, -12.0675), 4326)::geography, '064-223456', 4.5, ARRAY['Análisis Clínicos', 'Hematología', 'Bioquímica', 'Microbiología'], ARRAY[]::TEXT[], false),
('Laboratorio Referencial', 'lab', 'Calle Real 567, Huancayo', -12.0660, -75.2092, ST_SetSRID(ST_MakePoint(-75.2092, -12.0660), 4326)::geography, '064-224567', 4.4, ARRAY['Análisis Clínicos', 'Hematología', 'Parasitología'], ARRAY[]::TEXT[], false),
('Laboratorio Clínico San José', 'lab', 'Av. Ferrocarril 890, El Tambo, Huancayo', -12.0495, -75.2145, ST_SetSRID(ST_MakePoint(-75.2145, -12.0495), 4326)::geography, '064-247300', 4.2, ARRAY['Análisis Clínicos', 'Hematología', 'Inmunología'], ARRAY[]::TEXT[], false),

-- Farmacias
('Boticas y Salud - El Tambo', 'pharmacy', 'Av. Huancavelica 123, El Tambo, Huancayo', -12.0485, -75.2155, ST_SetSRID(ST_MakePoint(-75.2155, -12.0485), 4326)::geography, '064-247400', 4.3, ARRAY['Medicamentos', 'Productos Naturales', 'Delivery'], ARRAY[]::TEXT[], false),
('Inkafarma - El Tambo', 'pharmacy', 'Av. Ferrocarril 678, El Tambo, Huancayo', -12.0492, -75.2148, ST_SetSRID(ST_MakePoint(-75.2148, -12.0492), 4326)::geography, '064-247500', 4.4, ARRAY['Medicamentos', 'Delivery 24h'], ARRAY[]::TEXT[], false),
('Mifarma - El Tambo', 'pharmacy', 'Av. Huancavelica 456, El Tambo, Huancayo', -12.0478, -75.2162, ST_SetSRID(ST_MakePoint(-75.2162, -12.0478), 4326)::geography, '064-247600', 4.5, ARRAY['Medicamentos', 'Delivery'], ARRAY[]::TEXT[], false),
('Farmacia Universal', 'pharmacy', 'Jr. Amazonas 234, El Tambo, Huancayo', -12.0488, -75.2142, ST_SetSRID(ST_MakePoint(-75.2142, -12.0488), 4326)::geography, '064-247700', 4.1, ARRAY['Medicamentos', 'Productos Naturales'], ARRAY[]::TEXT[], false),

-- Centros Especializados
('Centro Oftalmológico Huancayo', 'clinic', 'Av. Giráldez 456, Huancayo', -12.0672, -75.2096, ST_SetSRID(ST_MakePoint(-75.2096, -12.0672), 4326)::geography, '064-225678', 4.6, ARRAY['Consulta Oftalmológica', 'Cirugía Láser', 'Exámenes Visuales'], ARRAY['Oftalmología'], false),
('Centro de Rehabilitación Física El Tambo', 'clinic', 'Av. La Libertad 345, El Tambo, Huancayo', -12.0505, -75.2165, ST_SetSRID(ST_MakePoint(-75.2165, -12.0505), 4326)::geography, '064-247800', 4.4, ARRAY['Fisioterapia', 'Terapia Ocupacional', 'Rehabilitación Deportiva'], ARRAY['Fisioterapia'], false),
('Centro Odontológico Dental Care', 'clinic', 'Calle Real 789, Huancayo', -12.0665, -75.2094, ST_SetSRID(ST_MakePoint(-75.2094, -12.0665), 4326)::geography, '064-226789', 4.7, ARRAY['Odontología General', 'Ortodoncia', 'Implantes'], ARRAY['Odontología'], false);

-- ============================================================================
-- VERIFICACIÓN
-- ============================================================================

SELECT 
  type,
  COUNT(*) as cantidad,
  COUNT(*) FILTER (WHERE emergency_available = true) as con_emergencia,
  ROUND(AVG(rating)::numeric, 1) as rating_promedio
FROM medical_centers
WHERE latitude BETWEEN -12.10 AND -12.00 
AND longitude BETWEEN -75.25 AND -75.20
GROUP BY type
ORDER BY cantidad DESC;

SELECT '✅ Datos de hospitales de Huancayo cargados exitosamente' AS status,
       COUNT(*) as total_centros
FROM medical_centers
WHERE latitude BETWEEN -12.10 AND -12.00 
AND longitude BETWEEN -75.25 AND -75.20;
