# 📘 Guía de API - Vitaly Backend

Documentación completa de endpoints para integración con el frontend.

---

## 🔐 Autenticación

Todos los endpoints requieren autenticación con Clerk JWT.

```typescript
// Obtener token en el frontend
const token = await clerk.session.getToken();

// Enviar en cada request
headers: {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
}
```

**Modo desarrollo**: También puedes usar el header `x-user-id` para testing sin autenticación completa.

---

## 📋 Índice de Endpoints

1. [Chat IA](#-1-chat-ia) - 3 endpoints
2. [Citas Médicas](#-2-citas-médicas) - 6 endpoints
3. [Centros Médicos](#-3-centros-médicos) - 3 endpoints
4. [Medicamentos](#-4-medicamentos) - 6 endpoints
5. [Historial Médico](#-5-historial-médico) - 6 endpoints
6. [Bienestar](#-6-bienestar) - 12 endpoints
7. [Perfil](#-7-perfil) - 5 endpoints
8. [Notificaciones](#-8-notificaciones) - 6 endpoints
9. [Autenticación](#-9-autenticación) - 1 endpoint

**Total: 48 endpoints**

---

## 🤖 1. Chat IA

### 1.1 Enviar Mensaje (Streaming)

```http
POST /api/chat
```

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "Tengo fiebre de 38.5°C" }
  ],
  "isPro": true
}
```

**Response:** `text/event-stream` (streaming)
```
data: {"type":"text","content":"Entiendo que..."}
data: {"type":"text","content":" tienes fiebre..."}
data: [DONE]
```

**Uso en React Native:**
```typescript
const response = await fetch('http://api.vitaly.app/api/chat', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ messages, isPro: true })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  
  const chunk = decoder.decode(value);
  // Procesar chunk...
}
```

### 1.2 Guardar Conversación

```http
POST /api/chat/conversations
```

**Request:**
```json
{
  "userId": "user_123",
  "messages": [...],
  "symptomType": "fever",
  "severity": "medium"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "conversationId": "uuid",
    "savedAt": "2024-01-15T10:30:00Z"
  }
}
```

### 1.3 Obtener Historial de Conversaciones

```http
GET /api/chat/conversations?userId={userId}&limit=20&offset=0
```

**Response:**
```json
{
  "success": true,
  "data": {
    "conversations": [
      {
        "id": "uuid",
        "symptomType": "fever",
        "severity": "medium",
        "messageCount": 5,
        "lastMessage": "Gracias por la información...",
        "createdAt": "2024-01-15T10:30:00Z"
      }
    ],
    "total": 45,
    "hasMore": true
  }
}
```

---

## 📅 2. Citas Médicas

### 2.1 Listar Citas

```http
GET /api/appointments?userId={userId}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "userId": "user_123",
      "doctorName": "Dr. García",
      "specialty": "Cardiología",
      "date": "2024-03-15",
      "time": "10:00",
      "location": "Hospital Central",
      "status": "scheduled",
      "notes": "Revisión anual"
    }
  ]
}
```

### 2.2 Obtener Citas Próximas

```http
GET /api/appointments/upcoming?userId={userId}
```

Retorna solo citas futuras con status "scheduled", ordenadas por fecha.

### 2.3 Obtener Cita Específica

```http
GET /api/appointments/:id?userId={userId}
```

### 2.4 Crear Cita

```http
POST /api/appointments
```

**Request:**
```json
{
  "userId": "user_123",
  "doctorName": "Dr. García",
  "specialty": "Cardiología",
  "date": "2024-03-15",
  "time": "10:00",
  "location": "Hospital Central",
  "notes": "Revisión anual"
}
```

### 2.5 Actualizar Cita

```http
PATCH /api/appointments/:id
```

**Request:**
```json
{
  "date": "2024-03-16",
  "time": "11:00",
  "notes": "Cambio de horario"
}
```

### 2.6 Cancelar Cita

```http
DELETE /api/appointments/:id?userId={userId}
```

---

## 🏥 3. Centros Médicos

### 3.1 Buscar Centros Cercanos

```http
GET /api/medical-centers/nearby?lat={lat}&lon={lon}&radius={meters}&type={type}
```

**Parámetros:**
- `lat`, `lon`: Coordenadas GPS (requerido)
- `radius`: Radio en metros (default: 5000)
- `type`: hospital | clinic | pharmacy | lab (opcional)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "ChIJ...",
      "name": "Hospital Central",
      "type": "hospital",
      "address": "Av. Principal 123",
      "latitude": -12.0464,
      "longitude": -77.0428,
      "distance": 1250,
      "phone": "+51 1 234567",
      "rating": 4.5,
      "reviewCount": 120,
      "isOpen": true,
      "emergencyAvailable": true,
      "services": ["Emergencias 24/7", "UCI", "Laboratorio"]
    }
  ]
}
```

**Uso en React Native:**
```typescript
import * as Location from 'expo-location';

const findNearbyHospitals = async () => {
  const location = await Location.getCurrentPositionAsync({});
  const { latitude, longitude } = location.coords;
  
  const response = await fetch(
    `http://api.vitaly.app/api/medical-centers/nearby?lat=${latitude}&lon=${longitude}&radius=5000&type=hospital`,
    { headers: { 'Authorization': `Bearer ${token}` } }
  );
  
  const { data } = await response.json();
  return data;
};
```

### 3.2 Obtener Detalles de Centro

```http
GET /api/medical-centers/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "ChIJ...",
    "name": "Hospital Central",
    "description": "Hospital de alta complejidad...",
    "address": "Av. Principal 123",
    "phone": "+51 1 234567",
    "emergencyPhone": "+51 1 234567",
    "website": "https://...",
    "rating": 4.5,
    "photos": ["url1", "url2"],
    "openingHours": ["Lunes: 24 horas", "Martes: 24 horas"],
    "services": ["Emergencias", "UCI", "Laboratorio"]
  }
}
```

### 3.3 Buscar por Nombre

```http
GET /api/medical-centers/search?q={query}&lat={lat}&lon={lon}
```

---

## 💊 4. Medicamentos

### 4.1 Listar Medicamentos

```http
GET /api/medications?userId={userId}&active=true
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "userId": "user_123",
      "name": "Ibuprofeno",
      "dosage": "400mg",
      "frequency": "cada 8 horas",
      "schedule": ["08:00", "16:00", "00:00"],
      "startDate": "2024-01-01",
      "endDate": "2024-01-15",
      "prescribedBy": "Dr. García",
      "active": true,
      "reminders": true,
      "stock": 20,
      "stockAlertThreshold": 5
    }
  ]
}
```

### 4.2 Obtener Medicamento Específico

```http
GET /api/medications/:id?userId={userId}
```

### 4.3 Agregar Medicamento

```http
POST /api/medications
```

**Request:**
```json
{
  "userId": "user_123",
  "name": "Ibuprofeno",
  "dosage": "400mg",
  "frequency": "cada 8 horas",
  "schedule": ["08:00", "16:00", "00:00"],
  "startDate": "2024-01-01",
  "endDate": "2024-01-15",
  "prescribedBy": "Dr. García",
  "reminders": true,
  "stock": 20,
  "stockAlertThreshold": 5
}
```

### 4.4 Actualizar Medicamento

```http
PATCH /api/medications/:id
```

### 4.5 Registrar Toma

```http
POST /api/medications/:id/log
```

**Request:**
```json
{
  "userId": "user_123",
  "takenAt": "2024-01-01T08:00:00Z",
  "skipped": false,
  "notes": "Tomado con alimentos"
}
```

### 4.6 Eliminar Medicamento

```http
DELETE /api/medications/:id?userId={userId}
```

---

## 📋 5. Historial Médico

### 5.1 Obtener Historial Completo

```http
GET /api/medical-history?userId={userId}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "user_123",
    "personalInfo": {
      "bloodType": "O+",
      "height": 175,
      "weight": 70,
      "allergies": ["Penicilina"],
      "chronicConditions": ["Hipertensión"]
    },
    "consultations": [...],
    "vaccinations": [...],
    "labResults": [...],
    "surgeries": [...],
    "hospitalizations": [...]
  }
}
```

### 5.2 Actualizar Información Personal

```http
PATCH /api/medical-history/:userId/personal-info
```

**Request:**
```json
{
  "bloodType": "O+",
  "height": 175,
  "weight": 70,
  "allergies": ["Penicilina"],
  "chronicConditions": ["Hipertensión"]
}
```

### 5.3 Agregar Consulta

```http
POST /api/medical-history/:userId/consultations
```

**Request:**
```json
{
  "date": "2024-01-15",
  "doctor": "Dr. García",
  "specialty": "Cardiología",
  "diagnosis": "Hipertensión controlada",
  "treatment": "Continuar medicación",
  "notes": "Presión arterial estable"
}
```

### 5.4 Agregar Vacuna

```http
POST /api/medical-history/:userId/vaccinations
```

**Request:**
```json
{
  "name": "COVID-19",
  "date": "2024-01-10",
  "nextDose": "2024-07-10",
  "notes": "Tercera dosis"
}
```

### 5.5 Agregar Resultado de Laboratorio

```http
POST /api/medical-history/:userId/lab-results
```

**Request:**
```json
{
  "type": "Hemograma completo",
  "date": "2024-01-05",
  "fileUrl": "https://...",
  "results": {
    "hemoglobina": "14.5 g/dL",
    "leucocitos": "7500/mm³"
  }
}
```

### 5.6 Eliminar Entrada

```http
DELETE /api/medical-history/:id?userId={userId}
```

---

## 📊 6. Bienestar

### 6.1 Obtener Resumen de Bienestar

```http
GET /api/wellness?userId={userId}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "score": 75,
    "metrics": [...],
    "habits": [...],
    "reminders": [...]
  }
}
```

### 6.2 Obtener Solo Métricas

```http
GET /api/wellness/metrics?userId={userId}&type={type}&startDate={date}&endDate={date}
```

**Tipos:** sleep | exercise | water | weight

### 6.3 Registrar Métrica

```http
POST /api/wellness/metrics
```

**Request:**
```json
{
  "userId": "user_123",
  "metricType": "sleep",
  "value": 7.5,
  "unit": "hours",
  "date": "2024-01-15",
  "notes": "Buen descanso"
}
```

### 6.4 Obtener Solo Hábitos

```http
GET /api/wellness/habits?userId={userId}
```

### 6.5 Crear Hábito

```http
POST /api/wellness/habits
```

**Request:**
```json
{
  "userId": "user_123",
  "name": "Ejercicio",
  "goalValue": 30,
  "goalUnit": "minutos",
  "color": "#4CAF50",
  "icon": "fitness"
}
```

### 6.6 Actualizar Progreso de Hábito

```http
PUT /api/wellness/habits/:habitId
```

**Request:**
```json
{
  "userId": "user_123",
  "currentValue": 25
}
```

### 6.7 Eliminar Hábito

```http
DELETE /api/wellness/habits/:id?userId={userId}
```

### 6.8 Obtener Recordatorios

```http
GET /api/wellness/reminders?userId={userId}
```

### 6.9 Crear Recordatorio

```http
POST /api/wellness/reminders
```

**Request:**
```json
{
  "userId": "user_123",
  "name": "Tomar agua",
  "time": "10:00",
  "frequency": "daily",
  "notes": "Hidratación importante"
}
```

### 6.10 Marcar Recordatorio como Completado

```http
POST /api/wellness/reminders/:reminderId/complete
```

### 6.11 Eliminar Recordatorio

```http
DELETE /api/wellness/reminders/:id?userId={userId}
```

### 6.12 Calcular Score de Bienestar

```http
POST /api/wellness/calculate-score
```

**Request:**
```json
{
  "userId": "user_123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "score": 75,
    "breakdown": {
      "sleep": 20,
      "exercise": 18,
      "nutrition": 15,
      "hydration": 22
    }
  }
}
```

---

## 👤 7. Perfil

### 7.1 Obtener Perfil

```http
GET /api/profile/:userId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "user_123",
    "firstName": "Juan",
    "lastName": "Pérez",
    "email": "juan@example.com",
    "phone": "+51 900 000 000",
    "avatarUrl": "https://...",
    "dateOfBirth": "1990-05-15",
    "gender": "male",
    "bloodType": "O+",
    "height": 175,
    "weight": 70,
    "allergies": ["Penicilina"],
    "chronicConditions": ["Hipertensión"],
    "emergencyContact": {
      "name": "María Pérez",
      "phone": "+51 900 000 001",
      "relationship": "Esposa"
    },
    "insurance": {
      "provider": "EsSalud",
      "policyNumber": "12345678",
      "validUntil": "2025-12-31"
    }
  }
}
```

### 7.2 Actualizar Perfil

```http
PUT /api/profile/:userId
```

**Request:**
```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "phone": "+51 900 000 000",
  "dateOfBirth": "1990-05-15",
  "gender": "male",
  "bloodType": "O+",
  "height": 175,
  "weight": 70
}
```

### 7.3 Actualizar Foto de Perfil

```http
POST /api/profile/:userId/photo
```

**Request:**
```json
{
  "photoUrl": "https://..."
}
```

### 7.4 Obtener Historial de Condiciones

```http
GET /api/profile/:userId/health-history
```

### 7.5 Agregar Condición al Historial

```http
POST /api/profile/:userId/health-history
```

**Request:**
```json
{
  "condition": "Diabetes tipo 2",
  "diagnosisDate": "2024-01-15",
  "status": "active",
  "notes": "Controlada con dieta"
}
```

---

## 🔔 8. Notificaciones

### 8.1 Obtener Notificaciones

```http
GET /api/notifications?userId={userId}&unreadOnly=true&limit=20
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "userId": "user_123",
      "type": "appointment_reminder",
      "title": "Cita Médica",
      "message": "Tienes una cita mañana a las 10:00",
      "read": false,
      "readAt": null,
      "data": {
        "appointmentId": "uuid"
      },
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ]
}
```

### 8.2 Crear Notificación

```http
POST /api/notifications
```

**Request:**
```json
{
  "userId": "user_123",
  "type": "reminder",
  "title": "Recordatorio",
  "message": "Tomar medicamento",
  "data": {
    "medicationId": "uuid"
  }
}
```

### 8.3 Marcar como Leída

```http
PATCH /api/notifications/:id/read
```

### 8.4 Marcar Todas como Leídas

```http
POST /api/notifications/read-all
```

**Request:**
```json
{
  "userId": "user_123"
}
```

### 8.5 Eliminar Notificación

```http
DELETE /api/notifications/:id?userId={userId}
```

### 8.6 Programar Notificación

```http
POST /api/notifications/schedule
```

**Request:**
```json
{
  "userId": "user_123",
  "type": "appointment_reminder",
  "scheduledFor": "2024-03-15T09:00:00Z",
  "data": {
    "appointmentId": "uuid",
    "title": "Cita en 1 hora",
    "body": "Tu cita con Dr. García es a las 10:00"
  }
}
```

---

## 🔑 9. Autenticación

### 9.1 Obtener Usuario Actual

```http
GET /api/auth/me
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "user_123",
    "email": "juan@example.com",
    "firstName": "Juan",
    "lastName": "Pérez",
    "avatarUrl": "https://..."
  }
}
```

---

## 📊 Códigos de Respuesta

### Éxito
- `200 OK` - Operación exitosa
- `201 Created` - Recurso creado

### Errores del Cliente
- `400 Bad Request` - Datos inválidos
- `401 Unauthorized` - No autenticado
- `403 Forbidden` - Sin permisos
- `404 Not Found` - Recurso no encontrado

### Errores del Servidor
- `500 Internal Server Error` - Error del servidor
- `503 Service Unavailable` - Servicio no disponible

### Formato de Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "El campo 'name' es requerido",
    "details": {
      "field": "name",
      "value": null
    }
  }
}
```

---

## 🚀 Ejemplos de Integración

### React Native con Axios

```typescript
import axios from 'axios';
import { useAuth } from '@clerk/clerk-expo';

const API_URL = 'http://api.vitaly.app';

export const useApi = () => {
  const { getToken } = useAuth();

  const api = axios.create({
    baseURL: API_URL,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Interceptor para agregar token
  api.interceptors.request.use(async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return api;
};

// Uso
const api = useApi();
const { data } = await api.get('/api/appointments');
```

### React Native con Fetch

```typescript
import { useAuth } from '@clerk/clerk-expo';

const API_URL = 'http://api.vitaly.app';

export const useApi = () => {
  const { getToken } = useAuth();

  const request = async (endpoint: string, options: RequestInit = {}) => {
    const token = await getToken();
    
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error.message);
    }

    return response.json();
  };

  return {
    get: (endpoint: string) => request(endpoint),
    post: (endpoint: string, body: any) => 
      request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    put: (endpoint: string, body: any) => 
      request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
    patch: (endpoint: string, body: any) => 
      request(endpoint, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (endpoint: string) => 
      request(endpoint, { method: 'DELETE' })
  };
};

// Uso
const api = useApi();
const appointments = await api.get('/api/appointments?userId=user_123');
```

---

## 🔧 Variables de Entorno del Frontend

```env
# Backend URL
EXPO_PUBLIC_BACKEND_URL=http://192.168.0.105:3000

# Clerk
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
```

---

## 📝 Notas Importantes

1. **Autenticación**: Todos los endpoints (excepto `/health`) requieren token JWT de Clerk
2. **userId**: Se extrae automáticamente del token, no es necesario enviarlo en el body
3. **Paginación**: Usa `limit` y `offset` para listados grandes
4. **Fechas**: Formato ISO 8601 (`2024-01-15T10:30:00Z`)
5. **Coordenadas**: Formato decimal (`-12.0464, -77.0428`)
6. **Streaming**: El endpoint de chat usa Server-Sent Events (SSE)

---

**Versión**: 1.0.0  
**Última actualización**: 2026-02-12
