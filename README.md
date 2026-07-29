# 🏥 Vitaly Backend

Backend API para la aplicación móvil Vitaly - Tu asistente de salud personal con IA.

---

## 🚀 Inicio Rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Edita .env con tus credenciales

# 3. Configurar base de datos (ver SETUP.md)

# 4. Iniciar servidor
npm start
```

El servidor estará disponible en `http://localhost:3000`

---

## 📚 Documentación

- **[API-GUIDE.md](API-GUIDE.md)** - Guía completa de endpoints para el frontend (48 endpoints)
- **[SETUP.md](SETUP.md)** - Instrucciones de instalación y configuración
- **[database/README.md](database/README.md)** - Documentación de base de datos
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Guía de deployment en producción

---

## ✨ Características Principales

- 🤖 **Chat IA Médico** - Asistente virtual con OpenAI GPT-4 y streaming
- 📅 **Gestión de Citas** - CRUD completo con recordatorios automáticos
- 🏥 **Centros Médicos** - Búsqueda geolocalizada con Google Places API
- 💊 **Control de Medicamentos** - Recordatorios, registro de tomas y stock
- 📋 **Historial Médico** - Consultas, vacunas, laboratorios, cirugías
- 📊 **Seguimiento de Bienestar** - Métricas de sueño, ejercicio, hidratación
- 🔔 **Notificaciones** - Sistema de notificaciones push programables
- 🔐 **Seguridad** - JWT con Clerk + Row Level Security (RLS)

---

## 🛠️ Stack Tecnológico

- **Runtime**: Node.js 18+ con TypeScript
- **Framework**: Express.js
- **Base de Datos**: PostgreSQL 14+ (Supabase)
- **Autenticación**: Clerk (JWT)
- **IA**: OpenAI GPT-4 / GPT-3.5 Turbo
- **Mapas**: Google Places API

---

## 📋 Requisitos

- Node.js 18+
- Cuenta de [Supabase](https://supabase.com)
- Cuenta de [Clerk](https://clerk.com)
- API Key de [OpenAI](https://platform.openai.com)
- API Key de [Google Places](https://console.cloud.google.com) (opcional)

---

## 🏗️ Estructura del Proyecto

```
vitaly-backend/
├── database/              # Scripts SQL (schema, triggers, RLS, seed)
├── src/
│   ├── index.ts          # Punto de entrada
│   ├── middleware/       # Auth, error handling, response
│   ├── routes/           # Endpoints API (9 módulos)
│   ├── lib/              # Utilidades (Supabase, DB, validación)
│   └── jobs/             # Tareas programadas
├── API-GUIDE.md          # 📘 Guía completa de endpoints
├── SETUP.md              # 🚀 Guía de instalación
├── DEPLOYMENT.md         # 🌐 Guía de deployment
└── README.md             # Este archivo
```

---

## 📊 Endpoints Disponibles

### 48 Endpoints Organizados en 9 Módulos

1. **Chat IA** (3 endpoints)
   - Enviar mensaje con streaming
   - Guardar conversación
   - Obtener historial

2. **Citas Médicas** (6 endpoints)
   - Listar, crear, actualizar, cancelar citas
   - Obtener citas próximas
   - Obtener cita específica

3. **Centros Médicos** (3 endpoints)
   - Buscar centros cercanos (GPS)
   - Obtener detalles de centro
   - Buscar por nombre

4. **Medicamentos** (6 endpoints)
   - Listar, crear, actualizar, eliminar
   - Registrar toma
   - Obtener medicamento específico

5. **Historial Médico** (6 endpoints)
   - Obtener historial completo
   - Agregar consultas, vacunas, laboratorios
   - Actualizar información personal

6. **Bienestar** (12 endpoints)
   - Métricas de salud (sueño, ejercicio, agua, peso)
   - Hábitos y objetivos
   - Recordatorios
   - Calcular score de bienestar

7. **Perfil** (5 endpoints)
   - Obtener y actualizar perfil
   - Actualizar foto
   - Gestionar historial de condiciones

8. **Notificaciones** (6 endpoints)
   - Listar, crear, eliminar
   - Marcar como leída
   - Programar notificaciones

9. **Autenticación** (1 endpoint)
   - Obtener usuario actual

**Ver [API-GUIDE.md](API-GUIDE.md) para documentación completa con ejemplos.**

---

## 🔐 Autenticación

Todos los endpoints requieren autenticación con Clerk JWT:

```typescript
// Frontend: Obtener token
const token = await clerk.session.getToken();

// Enviar en cada request
headers: {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
}
```

**Modo desarrollo**: También acepta header `x-user-id` para testing.

---

## 🧪 Testing

```bash
# Health check
curl http://localhost:3000/health

# Probar conectividad desde red local
node test-connection.js

# Test de endpoints (requiere token)
curl -X GET "http://localhost:3000/api/appointments?userId=user_123" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🌐 Deployment

### Opciones Soportadas

- **Railway** - Deploy automático con Git
- **Render** - Web service con build automático
- **Vercel** - Serverless functions
- **Docker** - Containerización completa
- **AWS / DigitalOcean / Heroku** - VPS tradicional

Ver [DEPLOYMENT.md](DEPLOYMENT.md) para instrucciones detalladas.

---

## 📊 Base de Datos

### 12 Tablas Principales

- `users`, `user_profiles` - Usuarios y perfiles
- `appointments` - Citas médicas
- `medications`, `medication_logs` - Medicamentos y tomas
- `medical_history` - Historial médico completo
- `conversations` - Chat IA
- `health_metrics`, `habits`, `reminders` - Bienestar
- `notifications` - Notificaciones
- `medical_centers` - Centros médicos

### Seguridad

- ✅ Row Level Security (RLS) en todas las tablas
- ✅ 40+ políticas de seguridad
- ✅ 9 triggers automáticos
- ✅ 35+ índices optimizados

Ver [database/README.md](database/README.md) para más detalles.

---

## 🔄 Integración con Frontend

### React Native con Clerk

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
    // ... más métodos
  };
};

// Uso
const api = useApi();
const appointments = await api.get('/api/appointments?userId=user_123');
```

Ver [API-GUIDE.md](API-GUIDE.md) para más ejemplos de integración.

---

## 🐛 Troubleshooting

### Error: "Network request failed"

1. Verifica que el backend esté corriendo
2. Verifica tu IP local: `ipconfig` (Windows) o `ifconfig` (Mac/Linux)
3. Actualiza `EXPO_PUBLIC_BACKEND_URL` en el `.env` del frontend
4. Verifica firewall de Windows:
   ```powershell
   netsh advfirewall firewall add rule name="Node Backend" dir=in action=allow protocol=TCP localport=3000
   ```

### Error: "OPENAI_API_KEY not configured"

1. Verifica que `OPENAI_API_KEY` esté en `.env`
2. Reinicia el servidor después de cambiar `.env`

### Error: "Supabase connection failed"

1. Verifica credenciales en `.env`
2. Asegúrate de haber ejecutado los scripts SQL en orden
3. Verifica que el proyecto de Supabase esté activo

Ver [SETUP.md](SETUP.md) para más soluciones.

---

## 🤝 Contribución

1. Fork el repositorio
2. Crea una rama: `git checkout -b feature/nueva-funcionalidad`
3. Commit cambios: `git commit -am 'Agregar nueva funcionalidad'`
4. Push a la rama: `git push origin feature/nueva-funcionalidad`
5. Crea un Pull Request

### Estándares de Código

- TypeScript estricto
- ESLint + Prettier configurados
- Comentarios en español
- Nombres descriptivos
- Manejo de errores consistente

---

## 📝 Variables de Entorno

```env
# Server
PORT=3000
NODE_ENV=development

# OpenAI
OPENAI_API_KEY=sk-proj-...

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Clerk
CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...

# Google Places (opcional)
GOOGLE_PLACES_API_KEY=AIza...
```

Ver [SETUP.md](SETUP.md) para configuración completa.

---

## 🔄 Roadmap

### Versión Actual (v1.0)
- ✅ 48 endpoints implementados
- ✅ Chat IA con streaming
- ✅ Gestión completa de salud
- ✅ Autenticación segura
- ✅ Base de datos con RLS

### Próximas Funcionalidades (v1.1)
- [ ] Notificaciones push nativas
- [ ] Telemedicina (videollamadas)
- [ ] Integración con wearables
- [ ] Análisis de imágenes médicas con IA
- [ ] Exportar historial a PDF

### Futuro (v2.0)
- [ ] Dashboard web para médicos
- [ ] Integración con sistemas hospitalarios (HL7/FHIR)
- [ ] IA predictiva para prevención
- [ ] Blockchain para historial inmutable

---

## 📄 Licencia

Este proyecto es privado y confidencial.

---

## 📞 Soporte

- **Documentación**: Ver archivos `.md` en el repositorio
- **Issues**: Crear issue en GitHub
- **Email**: [tu-email@example.com]

---

## 🎉 Estado del Proyecto

- ✅ **100% Funcional** - Todos los endpoints implementados
- ✅ **100% Seguro** - Autenticación y RLS configurados
- ✅ **100% Documentado** - Guías completas disponibles
- ✅ **Listo para Producción** - Sin problemas críticos

---

**Versión**: 1.0.0  
**Última actualización**: 2026-02-12  
**Mantenido por**: Vitaly Team
