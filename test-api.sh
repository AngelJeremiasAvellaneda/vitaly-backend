#!/bin/bash

# 🧪 Script de Testing para Vitaly Backend
# Ejecuta este script para probar todos los endpoints

BASE_URL="http://localhost:3000/api"
USER_ID="test-user-$(date +%s)"

echo "═══════════════════════════════════════════════════════════"
echo "🏥 VITALY BACKEND - TESTING SCRIPT"
echo "═══════════════════════════════════════════════════════════"
echo "User ID: $USER_ID"
echo ""

# ============================================================================
# 1. CHAT - Enviar síntoma al IA
# ============================================================================
echo "📝 TEST 1: Chat con IA (síntoma)"
echo "───────────────────────────────"
CHAT_RESPONSE=$(curl -s -X POST "$BASE_URL/chat" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \"Tengo dolor de cabeza y fiebre\",
    \"userId\": \"$USER_ID\"
  }")

echo "Response: $CHAT_RESPONSE"
echo ""

# ============================================================================
# 2. WELLNESS - Obtener resumen de salud
# ============================================================================
echo "💪 TEST 2: Obtener resumen de Bienestar"
echo "───────────────────────────────────────"
WELLNESS=$(curl -s -X GET "$BASE_URL/wellness?userId=$USER_ID")
echo "Response: $WELLNESS"
echo ""

# ============================================================================
# 3. WELLNESS - Registrar métrica de salud
# ============================================================================
echo "📊 TEST 3: Registrar métrica de salud (presión arterial)"
echo "─────────────────────────────────────────────────────────"
METRIC=$(curl -s -X POST "$BASE_URL/wellness/metrics" \
  -H "Content-Type: application/json" \
  -d "{
    \"userId\": \"$USER_ID\",
    \"metricType\": \"presion_arterial\",
    \"value\": 120,
    \"unit\": \"mmHg\",
    \"date\": \"$(date +%Y-%m-%d)\"
  }")

echo "Response: $METRIC"
echo ""

# ============================================================================
# 4. WELLNESS - Crear hábito
# ============================================================================
echo "🏃 TEST 4: Crear hábito de salud"
echo "─────────────────────────────────"
HABIT=$(curl -s -X POST "$BASE_URL/wellness/habits" \
  -H "Content-Type: application/json" \
  -d "{
    \"userId\": \"$USER_ID\",
    \"name\": \"Caminar 10,000 pasos\",
    \"goalValue\": 10000,
    \"goalUnit\": \"pasos\",
    \"color\": \"#FF6B6B\"
  }")

echo "Response: $HABIT"
HABIT_ID=$(echo "$HABIT" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "Habit ID: $HABIT_ID"
echo ""

# ============================================================================
# 5. WELLNESS - Actualizar progreso de hábito
# ============================================================================
if [ ! -z "$HABIT_ID" ]; then
  echo "📈 TEST 5: Actualizar progreso de hábito"
  echo "─────────────────────────────────────────"
  HABIT_UPDATE=$(curl -s -X PUT "$BASE_URL/wellness/habits/$HABIT_ID" \
    -H "Content-Type: application/json" \
    -d "{
      \"currentValue\": 8500
    }")

  echo "Response: $HABIT_UPDATE"
  echo ""
fi

# ============================================================================
# 6. WELLNESS - Crear recordatorio
# ============================================================================
echo "⏰ TEST 6: Crear recordatorio médico"
echo "────────────────────────────────────"
REMINDER=$(curl -s -X POST "$BASE_URL/wellness/reminders" \
  -H "Content-Type: application/json" \
  -d "{
    \"userId\": \"$USER_ID\",
    \"name\": \"Tomar Vitamina D\",
    \"time\": \"08:00\",
    \"frequency\": \"diario\",
    \"dosage\": \"1000 UI\",
    \"notes\": \"Con el desayuno\"
  }")

echo "Response: $REMINDER"
REMINDER_ID=$(echo "$REMINDER" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "Reminder ID: $REMINDER_ID"
echo ""

# ============================================================================
# 7. WELLNESS - Marcar recordatorio como completado
# ============================================================================
if [ ! -z "$REMINDER_ID" ]; then
  echo "✅ TEST 7: Marcar recordatorio como completado"
  echo "──────────────────────────────────────────────"
  REMINDER_COMPLETE=$(curl -s -X POST "$BASE_URL/wellness/reminders/$REMINDER_ID/complete" \
    -H "Content-Type: application/json")

  echo "Response: $REMINDER_COMPLETE"
  echo ""
fi

# ============================================================================
# 8. APPOINTMENTS - Crear cita médica
# ============================================================================
echo "📅 TEST 8: Crear cita médica"
echo "────────────────────────────"
APPOINTMENT=$(curl -s -X POST "$BASE_URL/appointments" \
  -H "Content-Type: application/json" \
  -d "{
    \"userId\": \"$USER_ID\",
    \"doctorName\": \"Dr. Juan García\",
    \"specialty\": \"Cardiología\",
    \"location\": \"Clínica Central, Piso 3\",
    \"date\": \"2024-02-15\",
    \"time\": \"14:30\",
    \"notes\": \"Revisión anual de presión arterial\"
  }")

echo "Response: $APPOINTMENT"
APPOINTMENT_ID=$(echo "$APPOINTMENT" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "Appointment ID: $APPOINTMENT_ID"
echo ""

# ============================================================================
# 9. APPOINTMENTS - Listar citas
# ============================================================================
echo "📋 TEST 9: Listar todas las citas"
echo "────────────────────────────────"
APPOINTMENTS=$(curl -s -X GET "$BASE_URL/appointments?userId=$USER_ID")
echo "Response: $APPOINTMENTS"
echo ""

# ============================================================================
# 10. APPOINTMENTS - Actualizar estado de cita
# ============================================================================
if [ ! -z "$APPOINTMENT_ID" ]; then
  echo "🔄 TEST 10: Actualizar estado de cita (confirmada)"
  echo "─────────────────────────────────────────────────"
  APT_UPDATE=$(curl -s -X PUT "$BASE_URL/appointments/$APPOINTMENT_ID/status" \
    -H "Content-Type: application/json" \
    -d "{
      \"status\": \"confirmada\"
    }")

  echo "Response: $APT_UPDATE"
  echo ""
fi

# ============================================================================
# 11. PROFILE - Obtener perfil de usuario
# ============================================================================
echo "👤 TEST 11: Obtener perfil de usuario"
echo "─────────────────────────────────────"
PROFILE=$(curl -s -X GET "$BASE_URL/profile/$USER_ID")
echo "Response: $PROFILE"
echo ""

# ============================================================================
# 12. PROFILE - Actualizar perfil
# ============================================================================
echo "✏️  TEST 12: Actualizar perfil de usuario"
echo "────────────────────────────────────────"
PROFILE_UPDATE=$(curl -s -X PUT "$BASE_URL/profile/$USER_ID" \
  -H "Content-Type: application/json" \
  -d "{
    \"firstName\": \"Carlos\",
    \"lastName\": \"Medina\",
    \"avatarUrl\": \"https://example.com/avatar.jpg\"
  }")

echo "Response: $PROFILE_UPDATE"
echo ""

# ============================================================================
# 13. PROFILE - Agregar condición al historial médico
# ============================================================================
echo "🏥 TEST 13: Agregar condición médica al historial"
echo "──────────────────────────────────────────────────"
HEALTH_HISTORY=$(curl -s -X POST "$BASE_URL/profile/$USER_ID/health-history" \
  -H "Content-Type: application/json" \
  -d "{
    \"condition\": \"Hipertensión\",
    \"diagnosisDate\": \"2023-06-15\",
    \"status\": \"activo\",
    \"notes\": \"Controlada con Losartán 50mg\"
  }")

echo "Response: $HEALTH_HISTORY"
echo ""

# ============================================================================
# 14. PROFILE - Obtener historial médico completo
# ============================================================================
echo "📚 TEST 14: Obtener historial médico completo"
echo "─────────────────────────────────────────────"
HISTORY=$(curl -s -X GET "$BASE_URL/profile/$USER_ID/health-history")
echo "Response: $HISTORY"
echo ""

# ============================================================================
# SUMMARY
# ============================================================================
echo "═══════════════════════════════════════════════════════════"
echo "✅ TESTING COMPLETADO"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "🧪 Endpoints Probados:"
echo "  ✓ POST /api/chat"
echo "  ✓ GET /api/wellness"
echo "  ✓ POST /api/wellness/metrics"
echo "  ✓ POST /api/wellness/habits"
echo "  ✓ PUT /api/wellness/habits/:id"
echo "  ✓ POST /api/wellness/reminders"
echo "  ✓ POST /api/wellness/reminders/:id/complete"
echo "  ✓ POST /api/appointments"
echo "  ✓ GET /api/appointments"
echo "  ✓ PUT /api/appointments/:id/status"
echo "  ✓ GET /api/profile/:userId"
echo "  ✓ PUT /api/profile/:userId"
echo "  ✓ POST /api/profile/:userId/health-history"
echo "  ✓ GET /api/profile/:userId/health-history"
echo ""
echo "📝 Test User ID: $USER_ID"
echo ""
echo "💡 Próximos pasos:"
echo "  1. Verifica la respuesta JSON de cada endpoint"
echo "  2. Comprueba que los datos se guardaron en Supabase"
echo "  3. Prueba desde el frontend usando generateAPIUrl()"
echo ""
