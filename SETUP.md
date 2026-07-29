# 🚀 Guía de Instalación y Configuración - Vitaly Backend

Instrucciones completas para poner en marcha el backend.

---

## 📋 Requisitos Previos

- Node.js 18+
- npm o yarn
- Cuenta de [Supabase](https://supabase.com)
- Cuenta de [Clerk](https://clerk.com)
- API Key de [OpenAI](https://platform.openai.com)
- API Key de [Google Places](https://console.cloud.google.com) (opcional)

---

## 🔧 Instalación

### 1. Clonar e Instalar Dependencias

```bash
git clone <repository-url>
cd vitaly-backend
npm install
```

### 2. Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
# =========================
# SERVER
# =========================
PORT=3000
NODE_ENV=development

# =========================
# OPENAI API
# =========================
OPENAI_API_KEY=sk-proj-...

# =========================
# SUPABASE
# =========================
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# =========================
# CLERK (Autenticación)
# =========================
CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_WEBHOOK_SECRET=whsec_...

# =========================
# GOOGLE PLACES API (Opcional)
# =========================
GOOGLE_PLACES_API_KEY=AIza...

# =========================
# CORS
# =========================
ALLOWED_ORIGINS=http://localhost:8081,exp://192.168.1.100:8081
```

### 3. Configurar Base de Datos en Supabase

#### 3.1 Crear Proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com)
2. Crea un nuevo proyecto
3. Copia las credenciales (URL, anon key, service role key)

#### 3.2 Ejecutar Scripts SQL

En el SQL Editor de Supabase, ejecuta los scripts en este orden:

```bash
1. database/schema.sql      # Crear tablas (12 tablas)
2. database/triggers.sql    # Configurar triggers (9 triggers)
3. database/rls.sql         # Configurar seguridad (40+ políticas)
4. database/seed.sql        # Datos de ejemplo (opcional)
```

**Importante**: Ejecuta cada script completo antes de pasar al siguiente.

Ver [database/README.md](database/README.md) para más detalles.

### 4. Configurar Clerk

#### 4.1 Crear Aplicación en Clerk

1. Ve a [clerk.com](https://clerk.com)
2. Crea una nueva aplicación
3. Habilita proveedores de autenticación (Email, Google, etc.)
4. Copia las API keys

#### 4.2 Configurar Webhooks (Opcional)

Para sincronizar usuarios entre Clerk y Supabase:

1. En Clerk Dashboard → Webhooks
2. Agrega endpoint: `https://your-api.com/api/webhooks/clerk`
3. Selecciona eventos: `user.created`, `user.updated`, `user.deleted`
4. Copia el webhook secret

### 5. Compilar y Ejecutar

```bash
# Compilar TypeScript
npm run build

# Iniciar servidor
npm start

# O en modo desarrollo (con hot reload)
npm run dev
```

**Salida esperada:**
```
✅ Variables de entorno validadas
🚀 Inicializando Vitaly Backend...
✅ Supabase client inicializado
✅ Service role client inicializado
✨ Server listening on http://0.0.0.0:3000
✨ También accesible en http://192.168.0.105:3000
⏰ Inicializando trabajos programados...
✅ Daily score job iniciado
```

---

## 🧪 Verificación

### 1. Health Check

```bash
curl http://localhost:3000/health
```

**Respuesta esperada:**
```json
{
  "status": "healthy",
  "timestamp": "2026-02-12T..."
}
```

### 2. Probar Conectividad desde Red Local

```bash
node test-connection.js
```

**Salida esperada:**
```
🔍 Probando conectividad del backend...
📡 Test 1: GET http://192.168.0.105:3000/health
✅ Health check exitoso
📡 Test 2: GET http://192.168.0.105:3000/api/wellness
✅ Endpoint con x-user-id exitoso
✅ Todos los tests completados
```

### 3. Probar Endpoint con Autenticación

```bash
# Obtener token de Clerk primero
TOKEN="your_clerk_jwt_token"

curl -X GET "http://localhost:3000/api/appointments?userId=user_123" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🔥 Troubleshooting

### Error: "OPENAI_API_KEY not configured"

**Solución:**
1. Verifica que `OPENAI_API_KEY` esté en `.env`
2. Reinicia el servidor después de cambiar `.env`
3. Verifica que el archivo `.env` esté en la raíz del proyecto

### Error: "Supabase connection failed"

**Solución:**
1. Verifica `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en `.env`
2. Asegúrate de haber ejecutado los scripts SQL en orden
3. Verifica que el proyecto de Supabase esté activo

### Error: "Clerk authentication failed"

**Solución:**
1. Verifica que `CLERK_SECRET_KEY` sea correcta
2. Asegúrate de enviar el token en el header: `Authorization: Bearer {token}`
3. Verifica que el token no haya expirado

### Error: "Port already in use"

**Solución:**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID {PID} /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

### Error: "Network request failed" (desde frontend)

**Solución:**
1. Verifica que el backend esté corriendo
2. Verifica tu IP local: `ipconfig` (Windows) o `ifconfig` (Mac/Linux)
3. Actualiza `EXPO_PUBLIC_BACKEND_URL` en el `.env` del frontend
4. Verifica que ambos dispositivos estén en la misma red WiFi
5. Verifica el firewall de Windows:
   ```powershell
   netsh advfirewall firewall add rule name="Node Backend" dir=in action=allow protocol=TCP localport=3000
   ```

---

## 🐳 Docker (Opcional)

### Usando Docker Compose

```bash
# Iniciar todos los servicios
docker-compose up -d

# Ver logs
docker-compose logs -f

# Detener servicios
docker-compose down
```

### Usando Docker solo

```bash
# Build imagen
docker build -t vitaly-backend .

# Run container
docker run -p 3000:3000 --env-file .env vitaly-backend
```

---

## 🌐 Deployment

### Opción 1: Railway

1. Conecta tu repositorio en [railway.app](https://railway.app)
2. Configura variables de entorno
3. Deploy automático en cada push a main

### Opción 2: Render

1. Crea nuevo Web Service en [render.com](https://render.com)
2. Build Command: `npm install && npm run build`
3. Start Command: `npm start`
4. Configura variables de entorno

### Opción 3: Vercel

1. Instala Vercel CLI: `npm i -g vercel`
2. Configura `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "src/index.ts",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "src/index.ts"
    }
  ]
}
```
3. Deploy: `vercel --prod`

### Checklist de Producción

- [ ] Variables de entorno configuradas
- [ ] Scripts SQL ejecutados en Supabase
- [ ] RLS policies activadas
- [ ] OpenAI API key válida
- [ ] Clerk configurado con dominio de producción
- [ ] CORS configurado con dominio específico
- [ ] HTTPS habilitado
- [ ] Rate limiting configurado
- [ ] Monitoring configurado (Sentry, Datadog, etc.)
- [ ] Backups automáticos de BD configurados

---

## 📊 Estructura de Base de Datos

### Tablas Principales

- `users` - Usuarios básicos
- `user_profiles` - Perfiles extendidos
- `appointments` - Citas médicas
- `medications` - Medicamentos
- `medication_logs` - Registro de tomas
- `medical_history` - Historial médico
- `conversations` - Chat IA
- `health_metrics` - Métricas de bienestar
- `habits` - Hábitos diarios
- `reminders` - Recordatorios
- `notifications` - Notificaciones
- `medical_centers` - Centros médicos

### Triggers Automáticos

1. `update_updated_at` - Actualiza timestamp en cada modificación
2. `calculate_wellness_score` - Calcula score de bienestar
3. `check_medication_low_stock` - Alerta de stock bajo
4. `schedule_appointment_reminder` - Programa recordatorios de citas
5. Y más... (ver `database/triggers.sql`)

### Row Level Security (RLS)

Todas las tablas tienen políticas RLS que aseguran que:
- Los usuarios solo pueden ver sus propios datos
- Las operaciones están autorizadas
- Los datos están protegidos a nivel de BD

---

## 🔐 Seguridad

### Autenticación

- JWT tokens con Clerk
- Middleware de autenticación en todas las rutas
- Validación automática de userId desde token
- Tokens con expiración automática

### Base de Datos

- Row Level Security (RLS) en todas las tablas
- Service role key solo para operaciones administrativas
- Queries automáticamente filtradas por user_id

### Mejores Prácticas

- Variables de entorno para secretos
- CORS configurado correctamente
- HTTPS obligatorio en producción
- Rate limiting recomendado
- Logs de seguridad y auditoría

---

## 📚 Documentación Adicional

- [API-GUIDE.md](API-GUIDE.md) - Guía completa de endpoints
- [database/README.md](database/README.md) - Documentación de base de datos
- [README.md](README.md) - Documentación general del proyecto

---

## 🎯 Próximos Pasos

1. ✅ Verificar que el backend esté corriendo
2. ✅ Probar endpoints con Postman o Thunder Client
3. ✅ Integrar con el frontend React Native
4. ✅ Configurar variables de entorno de producción
5. ✅ Desplegar en servidor de producción

---

**¿Necesitas ayuda?** Revisa la sección de Troubleshooting o consulta la documentación completa.

**Versión**: 1.0.0  
**Última actualización**: 2026-02-12
